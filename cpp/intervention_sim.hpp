#pragma once

#include "geo_cluster.hpp"
#include "rdi_engine.hpp"

#include <string>
#include <vector>

namespace villagepulse {

struct InterventionPlan {
  Sector targetSector;
  double improvementPoints = 0.0;
  double budgetLakhs = 0.0;
};

struct SimulationResult {
  double baselineRdi = 0.0;
  double projectedRdi = 0.0;
  double deltaRdi = 0.0;
  std::string targetSectorName;
  double totalBudgetLakhs = 0.0;
};

struct RankedIssue {
  std::string id;
  std::string village;
  std::string category;
  std::string priority;
  std::string status;
  int urgencyScore = 0;
};

/**
 * Simulates rural intervention impact on RDI scores and ranks open
 * community issues by weighted urgency.
 */
class InterventionSimulator {
 public:
  SimulationResult simulate(const VillageSurvey& survey,
                            const std::vector<InterventionPlan>& plans) const;

  std::vector<RankedIssue> prioritizeIssues(
      const std::vector<IssuePoint>& issues) const;
};

}  // namespace villagepulse
