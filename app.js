require([
        "esri/WebMap",
        "esri/views/MapView",
        "esri/widgets/LayerList",
        "esri/widgets/Legend",
        "esri/widgets/Expand",
        "esri/widgets/Home",
        "esri/widgets/Search"
    ], function(WebMap, MapView, LayerList, Legend, Expand, Home, Search) {

        const status = document.getElementById("status");
        let suitabilityLayer = null;
        let rendererTimer = null;

        let filterTimer = null;

        const avoidRoads = document.getElementById("avoidRoads");
        const avoidGolf = document.getElementById("avoidGolf");

        const roadDistance = document.getElementById("roadDistance");
        const golfDistance = document.getElementById("golfDistance");

        const roadDistanceLabel = document.getElementById("roadDistanceLabel");
        const golfDistanceLabel = document.getElementById("golfDistanceLabel");
        // Suitability categories

        const categories = [
            { field: "Transit", label: "Public Transportation" },
            { field: "Emergency", label: "Emergency Services" },
            { field: "Roads", label: "Road Accessibility" },
            { field: "Environment", label: "Environmental Quality" },
            { field: "Vegetation", label: "Vegetation" },
            { field: "Noise", label: "Low Noise" },
            { field: "Housing", label: "Housing Cost" },
            { field: "Amenities", label: "Shopping and Entertainment" },
            { field: "Crime", label: "Low Crime" },
            { field: "Schools", label: "School Accessibility" }
        ];

        // Default importance ratings

        const ratings = {};
        const weights = {};

        categories.forEach(category => {
                ratings[category.field] = 5;
                weights[category.field] = 0.1;
        });

        // Create slider controls

        const controls = document.getElementById("weightControls");

        categories.forEach(category => {

                const row = document.createElement("div");

                row.className = "weight-row";
                row.id = `row-${category.field}`;

                row.innerHTML = `
        <div class="weight-label">
            <label for="slider-${category.field}">
                ${category.label}
            </label>
            <span id="rating-${category.field}">5</span>
        </div>

        <div class="weight-slider-row">

            <input
                type="range"
                id="slider-${category.field}"
                min="0"
                max="10"
                step="1"
                value="5"
            >

            <span
                class="weight-percent"
                id="weight-${category.field}"
            >
                10.0%
            </span>

        </div>
    `;

                controls.appendChild(row);

                const slider = document.getElementById(
                    `slider-${category.field}`
                );

                slider.addEventListener("input", function () {

                        ratings[category.field] = Number(this.value);

                        updateWeights();

                });

        });

        // Normalize ratings into percentage weights

        function updateWeights() {

            const totalRating = Object.values(ratings)
            .reduce((sum, value) => sum + value, 0);

            categories.forEach(category => {

                    const field = category.field;

                    weights[field] = totalRating > 0
                    ? ratings[field] / totalRating
                    : 0;

                    document.getElementById(
                        `rating-${field}`
                    ).textContent = ratings[field];

                    document.getElementById(
                        `weight-${field}`
                    ).textContent =
                    (weights[field] * 100).toFixed(1) + "%";

                    document.getElementById(
                        `row-${field}`
                    ).classList.toggle(
                        "inactive",
                        ratings[field] === 0
                    );

            });

            document.getElementById("totalWeight")
            .textContent = totalRating > 0
            ? "100%"
            : "0%";

            document.getElementById("weightWarning")
            .textContent = totalRating === 0
            ? "Select at least one category above zero."
            : "";
            // Update map after slider adjustment

            clearTimeout(rendererTimer);

            rendererTimer = setTimeout(
                updateSuitabilityRenderer,
                200
            );

        }

        function updateAvoidanceFilters() {
            roadDistance.disabled = !avoidRoads.checked;
            golfDistance.disabled = !avoidGolf.checked;

            const roadFeet = Number(roadDistance.value);
            const golfMiles = Number(golfDistance.value);
            const golfFeet = golfMiles * 5280;

            roadDistanceLabel.textContent =
            roadFeet.toLocaleString() + " ft";

            golfDistanceLabel.textContent =
            golfMiles.toFixed(1) + " miles";

            if (!suitabilityLayer) return;

            const conditions = [];

            if (avoidRoads.checked) {
                conditions.push(`RoadDistFt >= ${roadFeet}`);
            }

            if (avoidGolf.checked) {
                conditions.push(`GolfDistFt >= ${golfFeet}`);
            }

            const filterExpression = conditions.length > 0
            ? conditions.join(" AND ")
            : "1=1";

            clearTimeout(filterTimer);

            filterTimer = setTimeout(function() {
                    suitabilityLayer.definitionExpression = filterExpression;

                    view.closePopup();
                }, 200);
        }

        avoidRoads.addEventListener("change", updateAvoidanceFilters);
        avoidGolf.addEventListener("change", updateAvoidanceFilters);

        roadDistance.addEventListener("input", updateAvoidanceFilters);
        golfDistance.addEventListener("input", updateAvoidanceFilters);


        function updateSuitabilityPopup(expression) {
            suitabilityLayer.popupTemplate = {
                title: "{LocationLabel}",

                outFields: ["*"],

                expressionInfos: [
                    {
                        name: "personalizedScore",
                        title: "Personalized Suitability Score",
                        expression: `Round(${expression}, 2)`
                    }
                ],

                content: [
                    {
                        type: "text",
                        text: `
                    <div style="padding: 10px 0;">
                        <strong>Personalized Suitability Score</strong>
                        <div style="
                            font-size: 30px;
                            color: #237da8;
                            font-weight: bold;
                            margin-top: 5px;
                        ">
                            {expression/personalizedScore} / 100
                        </div>
                    </div>
                `
                    },
                    {
                        type: "fields",
                        fieldInfos: [
                            {
                                fieldName: "Baseline",
                                label: "Equal-Weight Baseline",
                                format: { places: 2 }
                            },

                            ...categories.map(category => ({
                                        fieldName: category.field,
                                        label: category.label,
                                        format: { places: 2 }
                            })),

                            {
                                fieldName: "RoadDistFt",
                                label: "Distance to Major Road (ft)",
                                format: {
                                    places: 0,
                                    digitSeparator: true
                                }
                            },
                            {
                                fieldName: "GolfDistFt",
                                label: "Distance to Golf Course (ft)",
                                format: {
                                    places: 0,
                                    digitSeparator: true
                                }
                            }
                        ]
                    },
                    {
                        type: "text",
                        text: `
                    <p>
                        <a href="https://www.google.com/maps/search/?api=1&query={Latitude},{Longitude}"
                           target="_blank"
                           rel="noopener noreferrer">
                            Open cell center in Google Maps
                        </a>
                    </p>

                    <p>
                        <strong>Residential Cell ID:</strong> {CellID}
                        <br>
                        <strong>Jurisdiction:</strong> {Jurisdiction}
                        <br>
                        <strong>Location status:</strong> {LocationStatus}
                    </p>

                    <p style="font-size: 12px; color: #666;">
                        Scores represent relative suitability on a
                        scale from 0 to 100. Results are intended
                        for neighborhood-level screening, not
                        individual property assessment.
                        Location names and coordinates represent
                        the center of a 1,000-foot grid cell.
                    </p>
                `
                    }
                ]
            };
        }

        // Dynamically update suitability map colors

        function updateSuitabilityRenderer() {

            if (!suitabilityLayer) {
                return;
            }

            const totalRating = Object.values(ratings)
            .reduce((sum, value) => sum + value, 0);

            // Hide suitability results if all ratings are zero

            if (totalRating === 0) {

                suitabilityLayer.visible = false;
                view.closePopup();

                status.textContent =
                "Select at least one active category.";

                return;
            }

            suitabilityLayer.visible = true;

            // Build weighted suitability expression

            const expression = categories
            .filter(category => weights[category.field] > 0)
            .map(category => {

                    const field = category.field;
                    const weight = weights[field];

                    return `($feature.${field} * ${weight})`;

            })
            .join(" + ");

            // Create dynamic renderer

            suitabilityLayer.renderer = {

                type: "simple",

                symbol: {
                    type: "simple-fill",
                    color: "#3288bd",
                    outline: {
                        color: [0, 0, 0, 0],
                        width: 0
                    }
                },

                visualVariables: [

                    {
                        type: "color",

                        valueExpression: expression,

                        valueExpressionTitle:
                        "Personalized Suitability Score",

                        stops: [
                            { value: 0, color: "#ffffcc" },
                            { value: 40, color: "#ffffb2" },
                            { value: 50, color: "#c7e9b4" },
                            { value: 60, color: "#7fcdbb" },
                            { value: 70, color: "#41b6c4" },
                            { value: 80, color: "#225ea8" },
                            { value: 100, color: "#081d58" }
                        ]
                    }

                ]

            };
            updateSuitabilityPopup(expression);
            view.closePopup();
            status.textContent =
            "Personalized suitability map updated.";

        }
        // Reset button

        document.getElementById("resetWeights")
        .addEventListener("click", function () {

                categories.forEach(category => {

                        ratings[category.field] = 5;

                        document.getElementById(
                            `slider-${category.field}`
                        ).value = 5;

                });

                updateWeights();

        });

        // Initialize weights

        updateWeights();

        // Load the existing ArcGIS Online web map
        const webmap = new WebMap({
                portalItem: {
                    id: "a9803ca7cc7542729bf6bb3013620446"
                }
        });

        // Create the map view
        const view = new MapView({
                container: "viewDiv",
                map: webmap,
                center: [-118.25, 34.22],
                zoom: 8.7,
                constraints: {
                    snapToZoom: false
                }
        });

        const homeWidget = new Home({
                view: view
        });

        view.ui.add(homeWidget, "top-left");

        const searchWidget = new Search({
                view: view,
                popupEnabled: false,
                resultGraphicEnabled: true,
                allPlaceholder: "Search address or location"
        });

        view.ui.add(searchWidget, "top-right");

        const aboutButton = document.getElementById("aboutButton");
        const aboutDialog = document.getElementById("aboutDialog");
        const closeAbout = document.getElementById("closeAbout");

        aboutButton.addEventListener("click", function() {
                aboutDialog.showModal();
        });

        closeAbout.addEventListener("click", function() {
                aboutDialog.close();
        });

        aboutDialog.addEventListener("click", function(event) {
                if (event.target === aboutDialog) {
                    aboutDialog.close();
                }
        });

        const sidebar = document.getElementById("sidebar");
        const toggleSidebar = document.getElementById("toggleSidebar");

        toggleSidebar.addEventListener("click", function() {
                const collapsed = sidebar.classList.toggle("collapsed");

                toggleSidebar.textContent = collapsed ? "❯" : "❮";

                toggleSidebar.title = collapsed
                ? "Expand sidebar"
                : "Collapse sidebar";

                toggleSidebar.setAttribute(
                    "aria-label",
                    toggleSidebar.title
                );

                toggleSidebar.setAttribute(
                    "aria-expanded",
                    String(!collapsed)
                );
        });

        // Add layer visibility controls
        const layerList = new LayerList({
                view: view
        });

        const layerExpand = new Expand({
                view: view,
                content: layerList,
                expanded: false,
                expandTooltip: "Map Layers"
        });

        view.ui.add(layerExpand, "top-right");

        // Add the map legend
        const legend = new Legend({
                view: view
        });

        const legendExpand = new Expand({
                view: view,
                content: legend,
                expanded: true,
                expandTooltip: "Legend"
        });

        view.ui.add(legendExpand, "bottom-right");

        // Verify that the map loads
        view.when(function () {
                // Identify residential suitability layer

                suitabilityLayer = webmap.allLayers.find(
                    layer =>
                    layer.title === "Residential Suitability" &&
                    layer.type === "feature"
                );

                if (!suitabilityLayer) {

                    status.textContent =
                    "Residential suitability layer not found.";

                    console.error(
                        "Could not locate residential suitability layer."
                    );

                    return;
                }

                // Initialize dynamic map symbology

                updateSuitabilityRenderer();
                updateAvoidanceFilters();

        }).catch(function (error) {

                status.textContent = "Error loading web map.";

                console.error("Map loading error:", error);

        });

});
