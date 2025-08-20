// import { ctx } from "./chart.js";
const Stocks = ["AAPL", "MSFT", "GOOGL", "AMZN", "PYPL", "TSLA", "JPM", "NVDA", "NFLX", "DIS"];
const chartDataURL = "https://stock-market-api-k9vl.onrender.com/api/stocksdata";
const bookvalueProfitURL = "https://stock-market-api-k9vl.onrender.com/api/stocksstatsdata";
const summaryURL = "https://stock-market-api-k9vl.onrender.com/api/profiledata";

//------------ DOM elements
const timeBtnEl = document.querySelector(".time-btn");
const stockListEl = document.querySelector(".stock-list-buttons");
const summaryEl = document.querySelector("#summary");

// // ------------ global state
let myChart = null;
const crosshairPlugin = {
    id: "crosshair",
    afterDatasetsDraw(chart, args, pluginOptions) {
        const {
            ctx,
            chartArea: { top, bottom },
            tooltip,
            scales: { x },
        } = chart;

        if (tooltip._active && tooltip._active.length) {
            const activePoint = tooltip._active[0].element;

            // 1. Draw vertical line
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(activePoint.x, top);
            ctx.lineTo(activePoint.x, bottom);
            ctx.lineWidth = 1;
            ctx.strokeStyle = "white";
            ctx.stroke();
            ctx.restore();

            // 2. Get the label (timestamp) for this x position
            const label = tooltip.dataPoints[0].label;
            const date = new Date(label).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
            });
        }
    },
};

// ------------ fetch everything Once
(async function init() {
    try {
        const [chartRes, statsRes, profileRes] = await Promise.all([
            fetch(chartDataURL),
            fetch(bookvalueProfitURL),
            fetch(summaryURL),
        ]);
        const chartsData = await chartRes.json();
        const statsData = await statsRes.json();
        const summaryData = await profileRes.json();
        console.log(chartsData);

        renderStocksList(statsData, chartsData, summaryData);
        renderChart(chartsData, "AAPL", "5y");
    } catch (error) {
        console.log(error);
    }
})();

//------------------ render stocks list
function renderStocksList(statsData, chartsData, summaryData) {
    stockListEl.innerHTML = "";
    selectStock("AAPL", summaryData, chartsData);
    const stockObj = statsData.stocksStatsData[0];
    // console.log(stockObj);
    Object.entries(stockObj).forEach(([ticker, stats]) => {
        if (ticker === "_id") {
            return;
        } else {
            const li = document.createElement("li");
            const btn = document.createElement("button");
            btn.textContent = ticker;
            btn.addEventListener("click", () => selectStock(ticker, summaryData, chartsData));
            const priceSpan = document.createElement("span");
            priceSpan.textContent = `$${stats.bookValue.toFixed(2)}`;
            const profitSpan = document.createElement("span");
            const profit = stats.profit;
            profitSpan.textContent = `${profit.toFixed(2)}%`;
            profitSpan.style.color = profit > 0 ? "limegreen" : "red";
            li.appendChild(btn);
            li.appendChild(priceSpan);
            li.appendChild(profitSpan);
            stockListEl.appendChild(li);
        }
    });
}

//----------------- select stock
function selectStock(symbol, summaryData, chartsData) {
    showStockDetails(symbol, summaryData);
    renderChart(chartsData, symbol, "5y");
}

//----------------- show company details
function showStockDetails(symbol, summaryData) {
    const stockData = summaryData.stocksProfileData[0] || [];
    const desc = stockData[symbol] || "No description available.";
    summaryEl.textContent = desc.summary;
}

//--------------- render chart
function renderChart(chartData, symbol, range) {
    const ctx = document.getElementById("myChart").getContext("2d");

    // destroy previous chart if exists
    if (myChart) {
        myChart.destroy();
    }

    const timeStamps = chartData.stocksData[0][symbol];

    timeBtnEl.innerHTML = ""; // clear buttons ONCE

    Object.keys(timeStamps).forEach((rangeKey) => {
        const button = document.createElement("button");
        button.textContent = rangeKey;
        button.addEventListener("click", () => {
            if (rangeKey === "_id") {
                return;
            }
            renderChart(chartData, symbol, rangeKey);
        });
        timeBtnEl.appendChild(button);
    });

    const { value: prices, timeStamp: labels } = timeStamps[range];
    const formattedLabels = labels.map((ts) =>
        new Date(ts * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    );

    myChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: formattedLabels, // ✅ fixed
            datasets: [
                {
                    label: symbol, // ✅ fixed
                    data: prices,
                    borderColor: "lime",
                    borderWidth: 2,
                    pointRadius: 0,
                },
            ],
        },
        options: {
            responsive: true,
            scales: {
                x: { display: false },
                y: { display: false },
            },
            plugins: {
                tooltip: {
                    mode: "index",
                    intersect: false,
                    callbacks: {
                        label: (context) => symbol + ": $" + context.parsed.y.toFixed(2),
                    },
                },
                legend: { display: true },
            },
            interaction: {
                mode: "index",
                intersect: false,
            },
        },
        plugins: [crosshairPlugin],
    });
}
