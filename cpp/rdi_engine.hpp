#pragma once

#include <array>
#include <string>
#include <vector>

namespace villagepulse {

enum class Sector {
  Water = 0,
  Roads = 1,
  Healthcare = 2,
  Education = 3,
  Sanitation = 4,
  Infrastructure = 5
};

struct SectorMetric {
  Sector sector;
  double numerator = 0.0;
  double denominator = 0.0;

  double scorePercent() const;
  bool isComplete() const;
};

struct VillageSurvey {
  std::string villageName;
  std::string district;
  std::string periodLabel;
  std::array<SectorMetric, 6> metrics;
};

struct SectorSummary {
  std::string name;
  double score;
  double weight;
  double weightedContribution;
};

struct RdiReport {
  std::string villageName;
  std::string district;
  double rdiScore = 0.0;
  double completenessPercent = 0.0;
  std::string grade;
  std::string weakestSector;
  std::vector<SectorSummary> breakdown;
};

/**
 * Computes the weighted 6-sector Rural Development Index (RDI)
 * and data completeness from village survey records.
 */
class RdiEngine {
 public:
  static std::string sectorName(Sector sector);
  static double sectorWeight(Sector sector);
  static std::string classifyGrade(double rdiScore);

  RdiReport evaluate(const VillageSurvey& survey) const;
  std::vector<RdiReport> rankVillages(const std::vector<VillageSurvey>& surveys) const;
};

}  // namespace villagepulse
