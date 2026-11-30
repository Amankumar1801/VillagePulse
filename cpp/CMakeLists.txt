cmake_minimum_required(VERSION 3.16)
project(villagepulse_engine LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(villagepulse_engine
  main.cpp
  rdi_engine.cpp
  geo_cluster.cpp
  intervention_sim.cpp
)
