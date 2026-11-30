#include "geo_cluster.hpp"
#include "intervention_sim.hpp"
#include "rdi_engine.hpp"

#include <cassert>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <vector>

using namespace villagepulse;

namespace {

void runTests() {
  RdiEngine rdi;
  VillageSurvey bhagatpur{
      "Bhagatpur",
      "Jaipur, Rajasthan",
      "Q1 2026",
      {{
          {Sector::Water, 78, 100},
          {Sector::Roads, 60, 100},
          {Sector::Healthcare, 55, 100},
          {Sector::Education, 70, 100},
          {Sector::Sanitation, 50, 100},
          {Sector::Infrastructure, 65, 100},
      }}};

  RdiReport report = rdi.evaluate(bhagatpur);
  assert(report.rdiScore > 60.0 && report.rdiScore < 70.0);
  assert(report.completenessPercent == 100.0);
  assert(report.weakestSector == "Sanitation");
  assert(report.grade == "Developing");

  // Coordinate validation & Haversine tests
  assert(GeoClusterEngine::isValidCoordinate(26.22, 84.36) == true);
  assert(GeoClusterEngine::isValidCoordinate(0.0, 0.0) == false);
  assert(GeoClusterEngine::isValidCoordinate(95.0, 75.0) == false);

  double distKm = GeoClusterEngine::haversineKm(26.22, 84.36, 26.9245, 75.8145);
  assert(distKm > 800.0 && distKm < 920.0);

  // Spatial clustering tests
  GeoClusterEngine geo;
  std::vector<IssuePoint> issues = {
      {"VP-1", "Siwan", "water", "Submitted", "High", 26.2200, 84.3600, true},
      {"VP-2", "Siwan", "roads", "Verified", "Medium", 26.2202, 84.3602, true},
      {"VP-3", "Nagpur", "sanitation", "Resolved", "High", 21.1458, 79.0882, true},
      {"VP-4", "Hasua", "water", "Submitted", "High", 0.0, 0.0, false},
  };

  auto wideClusters = geo.cluster(issues, 13);
  assert(wideClusters.size() == 2);  // VP-1 & VP-2 cluster together; VP-4 ignored
  auto zoomClusters = geo.cluster(issues, 16);
  assert(zoomClusters.size() == 3);  // VP-1 & VP-2 separate at zoom >= 16

  // Intervention simulation & issue priority ranking
  InterventionSimulator sim;
  SimulationResult simRes = sim.simulate(
      bhagatpur, {{Sector::Sanitation, 20.0, 4.5}, {Sector::Healthcare, 15.0, 6.0}});
  assert(simRes.projectedRdi > simRes.baselineRdi);
  assert(std::abs(simRes.totalBudgetLakhs - 10.5) < 1e-6);

  auto prioritized = sim.prioritizeIssues(issues);
  assert(prioritized.size() == 3);  // Resolved VP-3 excluded
  assert(prioritized[0].urgencyScore >= prioritized[1].urgencyScore);
}

}  // namespace

int main() {
  runTests();

  std::cout << "=== VillagePulse C++17 Analytics & Geospatial Engine ===\n";
  std::cout << "All unit assertions passed.\n\n";

  RdiEngine rdi;
  VillageSurvey sample{
      "Siwan Model GP",
      "Siwan, Bihar",
      "2026-Q4",
      {{
          {Sector::Water, 82, 100},
          {Sector::Roads, 64, 100},
          {Sector::Healthcare, 58, 100},
          {Sector::Education, 75, 100},
          {Sector::Sanitation, 62, 100},
          {Sector::Infrastructure, 70, 100},
      }}};

  RdiReport report = rdi.evaluate(sample);
  std::cout << std::fixed << std::setprecision(1);
  std::cout << "Village: " << report.villageName << " (" << report.district << ")\n";
  std::cout << "RDI Score: " << report.rdiScore << " / 100 [" << report.grade << "]\n";
  std::cout << "Completeness: " << report.completenessPercent << "%\n";
  std::cout << "Weakest Sector: " << report.weakestSector << "\n";

  InterventionSimulator sim;
  SimulationResult result = sim.simulate(sample, {{Sector::Healthcare, 20.0, 5.5}});
  std::cout << "Projected RDI (+20% Healthcare, 5.5L budget): " << result.projectedRdi
            << " (+" << result.deltaRdi << ")\n";

  return 0;
}
