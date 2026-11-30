#include "rdi_engine.hpp"

#include <algorithm>
#include <cmath>
#include <stdexcept>

namespace villagepulse {

double SectorMetric::scorePercent() const {
  if (denominator <= 0.0 || numerator < 0.0) {
    return 0.0;
  }
  double ratio = (numerator / denominator) * 100.0;
  return std::max(0.0, std::min(100.0, ratio));
}

bool SectorMetric::isComplete() const {
  return denominator > 0.0 && numerator >= 0.0;
}

std::string RdiEngine::sectorName(Sector sector) {
  switch (sector) {
    case Sector::Water:
      return "Water";
    case Sector::Roads:
      return "Roads";
    case Sector::Healthcare:
      return "Healthcare";
    case Sector::Education:
      return "Education";
    case Sector::Sanitation:
      return "Sanitation";
    case Sector::Infrastructure:
      return "Infrastructure";
  }
  throw std::invalid_argument("Unknown sector");
}

double RdiEngine::sectorWeight(Sector sector) {
  switch (sector) {
    case Sector::Water:
      return 0.22;
    case Sector::Roads:
      return 0.16;
    case Sector::Healthcare:
      return 0.20;
    case Sector::Education:
      return 0.16;
    case Sector::Sanitation:
      return 0.14;
    case Sector::Infrastructure:
      return 0.12;
  }
  return 0.0;
}

std::string RdiEngine::classifyGrade(double rdiScore) {
  if (rdiScore >= 80.0) return "Thriving";
  if (rdiScore >= 60.0) return "Developing";
  if (rdiScore >= 40.0) return "Emerging";
  return "Critical";
}

RdiReport RdiEngine::evaluate(const VillageSurvey& survey) const {
  RdiReport report;
  report.villageName = survey.villageName;
  report.district = survey.district;

  double totalScore = 0.0;
  int completeCount = 0;
  double lowestScore = 101.0;
  std::string weakest = "N/A";

  for (const auto& metric : survey.metrics) {
    double score = metric.scorePercent();
    double weight = sectorWeight(metric.sector);
    double weighted = score * weight;
    totalScore += weighted;

    if (metric.isComplete()) {
      ++completeCount;
    }

    std::string name = sectorName(metric.sector);
    if (score < lowestScore) {
      lowestScore = score;
      weakest = name;
    }

    report.breakdown.push_back(SectorSummary{
        name,
        std::round(score * 10.0) / 10.0,
        weight,
        std::round(weighted * 100.0) / 100.0,
    });
  }

  report.rdiScore = std::round(totalScore * 10.0) / 10.0;
  report.completenessPercent =
      std::round((static_cast<double>(completeCount) / 6.0) * 1000.0) / 10.0;
  report.grade = classifyGrade(report.rdiScore);
  report.weakestSector = weakest;
  return report;
}

std::vector<RdiReport> RdiEngine::rankVillages(
    const std::vector<VillageSurvey>& surveys) const {
  std::vector<RdiReport> reports;
  reports.reserve(surveys.size());
  for (const auto& survey : surveys) {
    reports.push_back(evaluate(survey));
  }
  std::sort(reports.begin(), reports.end(),
            [](const RdiReport& a, const RdiReport& b) {
              return a.rdiScore > b.rdiScore;
            });
  return reports;
}

}  // namespace villagepulse
