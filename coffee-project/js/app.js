
async function loadCoffeeData() {
    try {
        const data = await d3.csv("data/coffee_survey.csv");

        console.log("Coffee survey loaded:", data);

        createCupsChart(data);
        createAgeChart(data);
        createFavoriteChart(data);
        createSpendingChart(data);
        createPriceChart(data);

    } catch (error) {
        console.error("Error loading coffee survey:", error);
    }
}

loadCoffeeData();
