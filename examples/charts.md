# Data Visualization Examples

This notebook demonstrates go-notebook's chart rendering capabilities
with realistic data.

```go:defs
import (
	"fmt"
	"math"
	"github.com/asymmetric-effort/go-notebook/nb/chart"
)
```

## Monthly Revenue Trend

```go:notebook name=line_chart
months := []float64{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12}

ctx.Chart(chart.Line{
	Title:  "Monthly Revenue (2026)",
	XLabel: "Month",
	YLabel: "Revenue ($K)",
	X:      months,
	Series: []chart.Series{
		{Name: "Product A", Values: []float64{45, 52, 61, 58, 72, 85, 91, 88, 95, 102, 110, 125}},
		{Name: "Product B", Values: []float64{30, 28, 35, 42, 48, 55, 60, 65, 58, 62, 70, 78}},
	},
})
fmt.Println("Revenue trend rendered.")
```

## Sales by Region

```go:notebook name=bar_chart
ctx.Chart(chart.Bar{
	Title:  "Q4 Sales by Region",
	Labels: []string{"North America", "Europe", "Asia Pacific", "Latin America"},
	Series: []chart.Series{
		{Name: "Q3", Values: []float64{320, 280, 195, 85}},
		{Name: "Q4", Values: []float64{385, 310, 240, 110}},
	},
})
fmt.Println("Regional sales rendered.")
```

## Market Share

```go:notebook name=pie_chart
ctx.Chart(chart.Pie{
	Title:  "Cloud Provider Market Share (2026)",
	Labels: []string{"AWS", "Azure", "GCP", "Oracle", "Other"},
	Values: []float64{31, 25, 11, 8, 25},
})
fmt.Println("Market share rendered.")
```

## Response Time Distribution

```go:notebook name=histogram
// Simulated API response times in milliseconds.
times := make([]float64, 200)
for i := range times {
	t := 50.0 + 30.0*math.Sin(float64(i)*0.1) + float64(i%17)*2.5
	times[i] = t
}

ctx.Chart(chart.Histogram{
	Title:  "API Response Time Distribution",
	XLabel: "Response Time (ms)",
	YLabel: "Frequency",
	Values: times,
	Bins:   15,
})
fmt.Println("Response time histogram rendered.")
```

## Correlation Analysis

```go:notebook name=scatter
// Simulated hours studied vs exam score.
hours := make([]float64, 50)
scores := make([]float64, 50)
for i := range hours {
	h := float64(i)/5.0 + 1.0
	s := 40.0 + h*5.0 + math.Sin(float64(i))*8.0
	hours[i] = h
	scores[i] = math.Min(s, 100)
}

ctx.Chart(chart.Scatter{
	Title:  "Study Hours vs Exam Score",
	XLabel: "Hours Studied",
	YLabel: "Exam Score",
	X:      hours,
	Y:      scores,
})
fmt.Println("Scatter plot rendered.")
```

## Summary

This notebook demonstrated five chart types:

- **Line chart**: time series with multiple data series
- **Bar chart**: categorical comparison across groups
- **Pie chart**: proportional composition
- **Histogram**: frequency distribution
- **Scatter plot**: correlation between two variables
