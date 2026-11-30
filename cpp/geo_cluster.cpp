#include "geo_cluster.hpp"

#include <cmath>
#include <map>

namespace villagepulse {

namespace {
constexpr double kEarthRadiusKm = 6371.0;
constexpr double kPi = 3.14159265358979323846;

double toRadians(double deg) {
  return (deg * kPi) / 180.0;
}
}  // namespace

bool GeoClusterEngine::isValidCoordinate(double lat, double lng) {
  if (!std::isfinite(lat) || !std::isfinite(lng)) return false;
  if (lat < -90.0 || lat > 90.0) return false;
  if (lng < -180.0 || lng > 180.0) return false;
  if (lat == 0.0 && lng == 0.0) return false;
  return true;
}

double GeoClusterEngine::haversineKm(double lat1, double lng1, double lat2, double lng2) {
  double dLat = toRadians(lat2 - lat1);
  double dLng = toRadians(lng2 - lng1);
  double a = std::sin(dLat / 2.0) * std::sin(dLat / 2.0) +
             std::cos(toRadians(lat1)) * std::cos(toRadians(lat2)) *
                 std::sin(dLng / 2.0) * std::sin(dLng / 2.0);
  double c = 2.0 * std::atan2(std::sqrt(a), std::sqrt(1.0 - a));
  return kEarthRadiusKm * c;
}

double GeoClusterEngine::cellSizeForZoom(int zoom) {
  if (zoom >= 17) return 0.00003;
  if (zoom >= 16) return 0.00008;
  if (zoom >= 15) return 0.0005;
  if (zoom >= 14) return 0.0025;
  if (zoom >= 12) return 0.008;
  return 0.025;
}

std::vector<ClusterGroup> GeoClusterEngine::cluster(
    const std::vector<IssuePoint>& issues, int zoom) const {
  double cell = cellSizeForZoom(zoom);
  std::map<std::string, std::vector<IssuePoint>> buckets;

  for (const auto& issue : issues) {
    if (!issue.hasCoords || !isValidCoordinate(issue.latitude, issue.longitude)) {
      continue;
    }
    long long gx = static_cast<long long>(std::floor(issue.latitude / cell));
    long long gy = static_cast<long long>(std::floor(issue.longitude / cell));
    std::string key = std::to_string(gx) + ":" + std::to_string(gy);
    buckets[key].push_back(issue);
  }

  std::vector<ClusterGroup> groups;
  groups.reserve(buckets.size());
  for (const auto& entry : buckets) {
    const auto& key = entry.first;
    const auto& items = entry.second;
    ClusterGroup group;
    group.key = key;
    double sumLat = 0.0;
    double sumLng = 0.0;
    for (const auto& item : items) {
      sumLat += item.latitude;
      sumLng += item.longitude;
      group.categoryCounts[item.category] += 1;
    }
    group.centerLat = sumLat / static_cast<double>(items.size());
    group.centerLng = sumLng / static_cast<double>(items.size());
    group.items = items;
    groups.push_back(std::move(group));
  }
  return groups;
}

}  // namespace villagepulse
