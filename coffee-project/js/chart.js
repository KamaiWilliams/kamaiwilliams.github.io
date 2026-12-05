
function createCupsChart(data) {

    // 1. Remove responses without an answer
    const validResponses = data.filter(d =>
        d.cups && d.cups.trim() !== ""
    );

    const counts = d3.rollup(
        validResponses,
        v => v.length,
        d => d.cups.trim()
    );

    const categories = [
        "Less than 1",
        "1",
        "2",
        "3",
        "4",
        "More than 4"
    ];

    const chartData = categories.map(category => ({
        cups: category,
        count: counts.get(category) || 0
    }));

    console.log("Cups chart data:", chartData);

    const width = 750;
    const height = 450;

    const margin = {
        top: 30,
        right: 30,
        bottom: 70,
        left: 70
    };

    // 5. Create SVG
    const svg = d3.select("#cups-chart")
        .html("")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%");

    // 6. Create x scale
    const x = d3.scaleBand()
        .domain(categories)
        .range([margin.left, width - margin.right])
        .padding(0.25);

    // 7. Create y scale
    const y = d3.scaleLinear()
        .domain([0, d3.max(chartData, d => d.count)])
        .nice()
        .range([height - margin.bottom, margin.top]);

    // 8. Add x axis
    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x));

    // 9. Add y axis
    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

    // 10. Draw bars
    svg.selectAll(".bar")
        .data(chartData)
        .join("rect")
        .attr("class", "bar")
        .attr("x", d => x(d.cups))
        .attr("y", d => y(d.count))
        .attr("width", x.bandwidth())
        .attr("height", d => y(0) - y(d.count));

    // 11. Add numbers above bars
    svg.selectAll(".bar-label")
        .data(chartData)
        .join("text")
        .attr("class", "bar-label")
        .attr("x", d => x(d.cups) + x.bandwidth() / 2)
        .attr("y", d => y(d.count) - 8)
        .attr("text-anchor", "middle")
        .text(d => d.count);
}


function createAgeChart(data) {

    // 1. Define the existing survey categories
    const ageCategories = [
        "<18 years old",
        "18-24 years old",
        "25-34 years old",
        "35-44 years old",
        "45-54 years old",
        "55-64 years old",
        ">65 years old"
    ];

    const cupCategories = [
        "Less than 1",
        "1",
        "2",
        "3",
        "4",
        "More than 4"
    ];

    // 2. Remove incomplete responses
    const validResponses = data.filter(d =>
        d.age && d.cups
    );

    // 3. Count responses by age and cups
    const counts = d3.rollup(
        validResponses,
        v => v.length,
        d => d.age.trim(),
        d => d.cups.trim()
    );

    // 4. Calculate percentages within each age group
    const chartData = [];

    ageCategories.forEach(age => {

        const ageCounts = counts.get(age) || new Map();

        const total = d3.sum(
            cupCategories,
            cups => ageCounts.get(cups) || 0
        );

        cupCategories.forEach(cups => {

            const count = ageCounts.get(cups) || 0;

            chartData.push({
                age: age,
                cups: cups,
                count: count,
                percentage: total ? (count / total) * 100 : 0
            });

        });
    });

    console.log("Age chart data:", chartData);

    // 5. Set up chart dimensions
    const width = 900;
    const height = 520;

    const margin = {
        top: 30,
        right: 30,
        bottom: 150,
        left: 65
    };

    // 6. Create SVG
    const svg = d3.select("#age-chart")
        .html("")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%");

    // 7. Create scales
    const x0 = d3.scaleBand()
        .domain(ageCategories)
        .range([margin.left, width - margin.right])
        .padding(0.2);

    const x1 = d3.scaleBand()
        .domain(cupCategories)
        .range([0, x0.bandwidth()])
        .padding(0.05);

    const y = d3.scaleLinear()
        .domain([0, 100])
        .range([height - margin.bottom, margin.top]);

    const color = d3.scaleOrdinal()
        .domain(cupCategories)
        .range(d3.schemeTableau10);

    // 8. Add x axis
    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x0));

    // 9. Add y axis
    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(
            d3.axisLeft(y)
                .ticks(5)
                .tickFormat(d => d + "%")
        );

    // 10. Draw grouped bars
    svg.selectAll(".age-group")
        .data(ageCategories)
        .join("g")
        .attr("class", "age-group")
        .attr("transform", d => `translate(${x0(d)},0)`)
        .selectAll("rect")
        .data(age => chartData.filter(d => d.age === age))
        .join("rect")
        .attr("x", d => x1(d.cups))
        .attr("y", d => y(d.percentage))
        .attr("width", x1.bandwidth())
        .attr("height", d => y(0) - y(d.percentage))
        .attr("fill", d => color(d.cups))
        .append("title")
        .text(d => `${d.age}: ${d.percentage.toFixed(1)}% drink ${d.cups} cups`);

    // 11. Add legend
    const legend = svg.append("g")
        .attr("transform", `translate(${margin.left}, ${height - 65})`);

    const legendItems = legend.selectAll(".legend-item")
        .data(cupCategories)
        .join("g")
        .attr("class", "legend-item")
        .attr("transform", (d, i) =>
            `translate(${(i % 3) * 250}, ${Math.floor(i / 3) * 25})`
        );

    legendItems.append("rect")
        .attr("width", 12)
        .attr("height", 12)
        .attr("fill", d => color(d));

    legendItems.append("text")
        .attr("x", 18)
        .attr("y", 11)
        .text(d => d + " cups")
        .style("font-size", "12px");
}


function createFavoriteChart(data) {

    // 1. Remove missing responses
    const validResponses = data.filter(d =>
        d.favorite && d.favorite.trim() !== ""
    );

    // 2. Count each favorite coffee
    const counts = d3.rollup(
        validResponses,
        v => v.length,
        d => d.favorite.trim()
    );

    // 3. Convert counts into an array and sort
    const chartData = Array.from(counts, ([coffee, count]) => ({
        coffee: coffee,
        count: count
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

    console.log("Favorite coffee data:", chartData);

    // 4. Set up dimensions
    const width = 750;
    const height = 450;

    const margin = {
        top: 20,
        right: 50,
        bottom: 40,
        left: 220
    };

    // 5. Create SVG
    const svg = d3.select("#favorite-chart")
        .html("")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%");

    const x = d3.scaleLinear()
        .domain([0, d3.max(chartData, d => d.count)])
        .nice()
        .range([margin.left, width - margin.right]);

    const y = d3.scaleBand()
        .domain(chartData.map(d => d.coffee))
        .range([margin.top, height - margin.bottom])
        .padding(0.25);

    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x));

    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

    svg.selectAll(".favorite-bar")
        .data(chartData)
        .join("rect")
        .attr("class", "favorite-bar")
        .attr("x", margin.left)
        .attr("y", d => y(d.coffee))
        .attr("width", d => x(d.count) - margin.left)
        .attr("height", y.bandwidth());

    svg.selectAll(".favorite-label")
        .data(chartData)
        .join("text")
        .attr("class", "favorite-label")
        .attr("x", d => x(d.count) + 8)
        .attr("y", d => y(d.coffee) + y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .text(d => d.count);
}


function createSpendingChart(data) {

    // 1. Remove missing responses
    const validResponses = data.filter(d =>
        d.total_spend && d.total_spend.trim() !== ""
    );

    // 2. Define spending categories in order
    const categories = [
        "<$20",
        "$20-$40",
        "$40-$60",
        "$60-$80",
        "$80-$100",
        ">$100"
    ];

    // 3. Count responses in each category
    const counts = d3.rollup(
        validResponses,
        v => v.length,
        d => d.total_spend.trim()
    );

    // 4. Create chart data
    const chartData = categories.map(category => ({
        spending: category,
        count: counts.get(category) || 0
    }));

    console.log("Spending chart data:", chartData);

    // 5. Set up dimensions
    const width = 750;
    const height = 420;

    const margin = {
        top: 20,
        right: 60,
        bottom: 45,
        left: 120
    };

    // 6. Create SVG
    const svg = d3.select("#spending-chart")
        .html("")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%");

    // 7. Create x scale
    const x = d3.scaleLinear()
        .domain([0, d3.max(chartData, d => d.count)])
        .nice()
        .range([margin.left, width - margin.right]);

    // 8. Create y scale
    const y = d3.scaleBand()
        .domain(categories)
        .range([margin.top, height - margin.bottom])
        .padding(0.25);

    // 9. Add x axis
    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x));

    // 10. Add y axis
    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

    // 11. Draw bars
    svg.selectAll(".spending-bar")
        .data(chartData)
        .join("rect")
        .attr("class", "spending-bar")
        .attr("x", margin.left)
        .attr("y", d => y(d.spending))
        .attr("width", d => x(d.count) - margin.left)
        .attr("height", y.bandwidth());

    // 12. Add numbers at the end of each bar
    svg.selectAll(".spending-label")
        .data(chartData)
        .join("text")
        .attr("class", "spending-label")
        .attr("x", d => x(d.count) + 8)
        .attr("y", d => y(d.spending) + y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .text(d => d.count);
}


function createPriceChart(data) {

    // 1. Define the price categories in order
    const categories = [
        "Less than $2",
        "$2-$4",
        "$4-$6",
        "$6-$8",
        "$8-$10",
        "$10-$15",
        "$15-$20",
        "More than $20"
    ];

    // 2. Remove missing responses from each question
    const paidResponses = data.filter(d =>
        d.most_paid && d.most_paid.trim() !== ""
    );

    const willingResponses = data.filter(d =>
        d.most_willing && d.most_willing.trim() !== ""
    );

    // 3. Count responses for each question
    const paidCounts = d3.rollup(
        paidResponses,
        v => v.length,
        d => d.most_paid.trim()
    );

    const willingCounts = d3.rollup(
        willingResponses,
        v => v.length,
        d => d.most_willing.trim()
    );

    // 4. Calculate percentages
    const chartData = categories.map(category => ({
        price: category,
        paid: (paidCounts.get(category) || 0) / paidResponses.length * 100,
        willing: (willingCounts.get(category) || 0) / willingResponses.length * 100,
        paidCount: paidCounts.get(category) || 0,
        willingCount: willingCounts.get(category) || 0
    }));

    console.log("Price comparison data:", chartData);

    // 5. Set up dimensions
    const width = 900;
    const height = 520;

    const margin = {
        top: 30,
        right: 40,
        bottom: 50,
        left: 140
    };

    // 6. Create SVG
    const svg = d3.select("#price-chart")
        .html("")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%");

    // 7. Create scales
    const x = d3.scaleLinear()
        .domain([0, d3.max(chartData, d =>
            Math.max(d.paid, d.willing)
        )])
        .nice()
        .range([margin.left, width - margin.right]);

    const y0 = d3.scaleBand()
        .domain(categories)
        .range([margin.top, height - margin.bottom])
        .padding(0.2);

    const y1 = d3.scaleBand()
        .domain(["paid", "willing"])
        .range([0, y0.bandwidth()])
        .padding(0.1);

    const color = d3.scaleOrdinal()
        .domain(["paid", "willing"])
        .range(["#a85b3c", "#d6a36f"]);

    // 8. Add x axis
    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(
            d3.axisBottom(x)
                .ticks(5)
                .tickFormat(d => d + "%")
        );

    // 9. Add y axis
    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y0));

    // 10. Create groups for each price category
    const groups = svg.selectAll(".price-group")
        .data(chartData)
        .join("g")
        .attr("class", "price-group")
        .attr("transform", d => `translate(0,${y0(d.price)})`);

    // 11. Draw the actual paid bars
    groups.append("rect")
        .attr("x", margin.left)
        .attr("y", y1("paid"))
        .attr("width", d => x(d.paid) - margin.left)
        .attr("height", y1.bandwidth())
        .attr("fill", color("paid"))
        .append("title")
        .text(d => `${d.paidCount} respondents (${d.paid.toFixed(1)}%)`);

    // 12. Draw the willing to pay bars
    groups.append("rect")
        .attr("x", margin.left)
        .attr("y", y1("willing"))
        .attr("width", d => x(d.willing) - margin.left)
        .attr("height", y1.bandwidth())
        .attr("fill", color("willing"))
        .append("title")
        .text(d => `${d.willingCount} respondents (${d.willing.toFixed(1)}%)`);

    // 13. Add legend
    const legend = svg.append("g")
        .attr("transform", `translate(${margin.left}, ${height - 15})`);

    const legendItems = [
        { label: "Most paid", key: "paid" },
        { label: "Most willing to pay", key: "willing" }
    ];

    const legendGroup = legend.selectAll(".legend-item")
        .data(legendItems)
        .join("g")
        .attr("class", "legend-item")
        .attr("transform", (d, i) => `translate(${i * 220},0)`);

    legendGroup.append("rect")
        .attr("width", 12)
        .attr("height", 12)
        .attr("fill", d => color(d.key));

    legendGroup.append("text")
        .attr("x", 18)
        .attr("y", 11)
        .text(d => d.label)
        .style("font-size", "12px");
}
