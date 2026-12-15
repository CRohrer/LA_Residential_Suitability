# Los Angeles County Residential Suitability

An interactive GIS decision-support application that allows users to explore residential areas in Los Angeles County based on their individual environmental, accessibility, and socioeconomic preferences.

## Live application

[Open the interactive map](../../deployments/github-pages)

Designed for desktop browsers. No ArcGIS account is required to view the publicly deployed application.

## Project overview

Rather than identifying a single ideal place to live, this academic GIS project uses a customizable multicriteria suitability model. The final analysis includes **35,526 residential grid cells**, each approximately 1,000 × 1,000 feet. Users assign importance ratings to ten categories and can independently exclude areas near major roads or golf courses.

## Application features

- Ten adjustable importance sliders (0–10), automatically normalized to weights totaling 100% when at least one category is active.
- Dynamic suitability scores and continuous yellow-to-blue map symbology.
- Optional major road avoidance (0–1,000 feet) and golf course avoidance (0–3 miles).
- Cell popups showing personalized and baseline scores, category scores, location names, and distances.
- Google Maps links to cell centers, address search, reference layers, and methodology documentation.

## Suitability criteria

| Category | Scoring approach |
| --- | --- |
| Public transportation | Proximity to bus stops and Metro rail stations |
| Emergency services | Proximity to police and fire stations |
| Road accessibility | Proximity to major roads and freeway ramps |
| Environmental quality | Inverse CalEnviroScreen pollution burden percentile |
| Vegetation | Mean Landsat 8 NDVI, normalized to 0–100 |
| Low noise | Energy-averaged modeled transportation noise, reverse scored using 45–75 dBA thresholds |
| Housing cost | Reverse percentile rank of median residential assessed property values |
| Shopping and entertainment | Proximity to shopping centers and recreational destinations |
| Low crime | Reverse percentile rank of modeled census tract crime index |
| School accessibility | Proximity to public elementary, middle, high schools and preschools |

## Processing workflow

![GIS processing and web deployment workflow](workflow.png)

Spatial datasets were standardized to NAD83(2011) California State Plane Zone 5 (US survey feet, EPSG:6424) and aligned to a common 1,000-foot analysis grid. Distance-based criteria used planar proximity, with buffered inputs where applicable to reduce boundary effects. Raster aggregation, spatial joins, and Python-based processing were used to derive category scores.

Qualifying single-family and condominium assessor records identified 35,581 residential cells. Of these, 35,526 (99.85%) had valid scores for all ten criteria and were retained. Each category was standardized to a 0–100 scale, with higher values representing more desirable conditions under the model assumptions.

For category ratings `r` and standardized scores `s`, the personalized score is:

```text
weight_i = r_i / sum(r)
Suitability = sum(weight_i × s_i)
```

The equal-weight baseline assigns 10% to each category. Avoidance filters operate independently of scoring and exclude cells that fail selected distance thresholds. If all ratings are zero, the suitability layer is hidden.

Cell centers were used to assign city/community labels, neighborhood information, and geographic coordinates. The final grid and reference layers were published to ArcGIS Online. The JavaScript application uses Arcade expressions for dynamic rendering and popup scores, and feature-layer definition expressions for avoidance filtering.

## Baseline results and validation

| Metric | Result |
| --- | ---: |
| Complete residential cells | 35,526 |
| Minimum baseline score | 42.68 |
| Maximum baseline score | 87.96 |
| Mean baseline score | 71.64 |
| Standard deviation | 5.59 |
| Cells remaining with 1,000-ft road avoidance | 28,595 |
| Cells remaining with 2-mile golf avoidance | 15,712 |
| Cells remaining with both thresholds | 12,614 |

Data validation included grid alignment, score ranges, missing values, unique cell identifiers, and location joins. Desktop application testing covered 25 functional checks across weighting, filtering, navigation, and interface behavior. Anonymous access was confirmed in a private browser window. Mobile compatibility was outside the project scope.

## Technologies and skills

- **ArcGIS Pro / Spatial Analyst:** raster analysis, distance accumulation, zonal statistics, spatial joins, coordinate transformations and cartography.
- **Python / ArcPy / NumPy / pandas:** data preparation, automation, aggregation, ranking and quality control.
- **ArcGIS Online:** hosted feature and tile layers, web map configuration and publishing.
- **ArcGIS Maps SDK for JavaScript 4.34 / Arcade:** interactive map, dynamic renderers, popups and attribute filtering.
- **HTML / CSS / JavaScript / GitHub Pages:** interface development and public web deployment.

## Data sources

- [CalEnviroScreen 5.0](https://data.ca.gov/@california-office-of-environmental-health-hazard-assessment/calenviroscreen-5-0/r/31ddb21a-44bb-4cb0-81d8-6e2f80ee359d) — OEHHA.
- [National Transportation Noise Map](https://www.bts.gov/geospatial/national-transportation-noise-map) — Bureau of Transportation Statistics.
- [Landsat 8 Collection 2 Level-2 imagery](https://earthexplorer.usgs.gov/) — USGS, October 8, 2026, path 041, rows 036 and 037.
- [Metro GIS data](https://developer.metro.net/gis-data/) — bus and rail stops.
- [LA County Sheriff and Police Stations](https://egis-lacounty.hub.arcgis.com/datasets/19d2bcfd18054942bda2c95b47bf1927/explore) and [Fire/EMS Stations](https://hub.arcgis.com/datasets/fedmaps::fire-stations-ems-stations/explore).
- [LA County roads](https://data.lacounty.gov/datasets/a1543cfa466b45aab01d5ee75152ccb0_9/explore) and [USGS National Map transportation](https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer).
- [LA County Land Types](https://public.gis.lacounty.gov/public/rest/services/LACounty_Dynamic/Land_Types/MapServer) — schools, amenities and golf courses.
- [2026 Assessor Parcel Data Roll](https://data.lacounty.gov/datasets/0d3ac33a76e1495bb7fc522a8085729c/explore).
- [2022 Total Crime Index](https://www.arcgis.com/home/item.html?id=d888b1207c204612a9fe8b1a78193f63#overview) — Applied Geographic Solutions.
- [City and community boundaries](https://csulb.maps.arcgis.com/home/item.html?id=859d1890b4434ebfa6d1b07dfe446e99#overview), [Countywide Statistical Areas](https://egis-lacounty.hub.arcgis.com/datasets/lacounty::cities-and-communities-statistical-areas/about), and [LA County boundary](https://egis-lacounty.hub.arcgis.com/datasets/8b26838d162d4e908ba48375f625a159/explore).

See the application's About & Methodology panel for additional source details.

## Limitations

Scores are relative screening indicators, not probabilities or guarantees of residential quality or safety. Proximity does not measure network travel times, assessed values are not market prices or affordability, and modeled crime data do not represent current incidents. Transportation noise excludes other noise sources; areas without reported values were assigned 45 dBA. Golf avoidance was motivated by [research on proximity and Parkinson disease](https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2833716), not an established causal relationship or safe distance. The grid resolution is unsuitable for individual property assessment.

## Repository structure

```text
index.html    Application layout and methodology
style.css     Desktop interface styling
app.js        Map initialization, weighting, filters and popups
workflow.png  Processing workflow diagram
README.md     Project documentation
```

To run locally, open the repository folder in Visual Studio Code and serve `index.html` using Live Server or another local HTTP server. An internet connection and access to the hosted ArcGIS Online services are required. This repository contains the web application, not the original GIS datasets or geoprocessing notebooks. Third-party data remain subject to their respective terms of use.
