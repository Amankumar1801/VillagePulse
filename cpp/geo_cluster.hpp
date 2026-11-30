#pragma once

#include <string>
#include <unordered_map>
#include <vector>

namespace villagepulse {

struct IssuePoint {
  std::string id;
  std::string village;
  std::string category;
  std::string status;
  std::string priority;
  double latitude = 0.0;
  double longitude = 0.0;
  bool hasCoords = false;
};

struct ClusterGroup {
  std::string key;
  double centerLat = 0.0;
  double centerLng = 0.0;
  std::vector<IssuePoint> items;
  std::unordered_map<std::string, int> categoryCounts;
};

/**
 * Provides WGS84 coordinate validation, Haversine distance calculation,
 * and zoom-aware grid spatial clustering for community issue pins.
 */
class GeoClusterEngine {
 public:
  static bool isValidCoordinate(double lat, double lng);
  static double haversineKm(double lat1, double lng1, double lat2, double lng2);
  static double cellSizeForZoom(int zoom);

  std::vector<ClusterGroup> cluster(const std::vector<IssuePoint>& issues,
                                    int zoom) const;
};

}  // namespace villagepulse
