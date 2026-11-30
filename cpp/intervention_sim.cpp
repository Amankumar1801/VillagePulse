#include "intervention_sim.hpp"

#include <algorithm>
#include <cmath>
#include <numeric>

namespace villagepulse {

namespace {
int priorityWeight(const std::string& priority) {
  if (priority == "High") return 30;
  if (priority == "Medium") return 20;
  return 10;
}

int statusWeight(const std::string& status) {
  if (status == "Submitted") return 15;
  if (status == "Verified") return 12;
  if (status == "Assigned") return 8;
  if (status == "In Progress") return 5;
  return 0;  // Resolved
}
}  // namespace

SimulationResult InterventionSimulator::simulate(
    const VillageSurvey& survey,
    const std::vector<InterventionPlan>& plans) const {
  RdiEngine engine;
  RdiReport baseline = engine.evaluate(survey);

  VillageSurvey projected = survey;
  double budgetSum = 0.0;
  std::string primaryTarget = "Multiple";

  if (plans.size() == 1) {
    primaryTarget = RdiEngine::sectorName(plans[0].targetSector);
  }

  for (const auto& plan : plans) {
    budgetSum += std::max(0.0, plan.budgetLakhs);
    for (auto& metric : projected.metrics) {
      if (metric.sector == plan.targetSector && metric.denominator > 0.0) {
        double currentPct = metric.scorePercent();
        double targetPct = std::max(0.0, std::min(100.0, currentPct + plan.improvementPoints));
        metric.numerator = (targetPct / 100.0) * metric.denominator;
      }
    }
  }

  RdiReport after = engine.evaluate(projected);
  double delta = std::round((after.rdiScore - baseline.rdiScore) * 10.0) / 10.0;

  return SimulationResult{
      baseline.rdiScore,
      after.rdiScore,
      delta,
      primaryTarget,
      std::round(budgetSum * 100.0) / 100.0,
  };
}

std::vector<RankedIssue> InterventionSimulator::prioritizeIssues(
    const std::vector<IssuePoint>& issues) const {
  std::vector<RankedIssue> ranked;
  ranked.reserve(issues.size());

  for (const auto& issue : issues) {
    if (issue.status == "Resolved") continue;
    int score = priorityWeight(issue.priority) + statusWeight(issue.status);
    ranked.push_back(RankedIssue{
        issue.id,
        issue.village,
        issue.category,
        issue.priority,
        issue.status,
        score,
    });
  }

  std::sort(ranked.begin(), ranked.end(),
            [](const RankedIssue& a, const RankedIssue& b) {
              if (a.urgencyScore != b.urgencyScore) {
                return a.urgencyScore > b.urgencyScore;
              }
              return a.id < b.id;
            });
  return ranked;
}

}  // namespace villagepulse
