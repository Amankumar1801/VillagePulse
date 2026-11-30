# VillagePulse C++17 Analytics & Geospatial Engine

Standalone C++17 module implementing core rural intelligence computations for VillagePulse:

- **`rdi_engine.hpp/.cpp`**: Weighted 6-sector Rural Development Index (RDI) scoring, completeness calculation, classification grades, and village ranking.
- **`geo_cluster.hpp/.cpp`**: WGS84 coordinate validation, Haversine distance (`km`), and zoom-level spatial clustering for community issue coordinates.
- **`intervention_sim.hpp/.cpp`**: Sector intervention impact simulation and urgency-based issue prioritization.
- **`main.cpp`**: Built-in unit assertion suite and CLI summary runner.

## Build & Run

Using `g++`:
```bash
g++ -std=c++17 -O2 -Wall -Wextra main.cpp rdi_engine.cpp geo_cluster.cpp intervention_sim.cpp -o villagepulse_engine
./villagepulse_engine
```

Using `CMake`:
```bash
cmake -S . -B build
cmake --build build
```
