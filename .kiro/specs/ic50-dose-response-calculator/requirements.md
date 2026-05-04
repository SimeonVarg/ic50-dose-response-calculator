# Requirements Document

## Introduction

This document defines the requirements for a web-based Automated Dose-Response (IC50) Calculator built with Next.js. The application enables oncology researchers to upload plate reader CSV data, automatically compute IC50 values using 4-parameter logistic (4PL) regression, and visualize sigmoidal dose-response curves interactively. All computation occurs client-side with no backend dependencies, enabling zero-configuration deployment to platforms like Vercel.

## Glossary

- **IC50**: The half-maximal inhibitory concentration; the drug concentration at which 50% of the maximum inhibitory effect is observed
- **4PL_Regression**: A 4-parameter logistic regression model defined by the equation: y = Bottom + (Top - Bottom) / (1 + (x / IC50)^HillSlope), used to fit sigmoidal dose-response curves
- **Dose_Response_Curve**: A sigmoidal curve plotting drug concentration (x-axis, log scale) against normalized cell viability (y-axis, percentage)
- **CSV_Parser**: The module responsible for reading and validating uploaded CSV files containing plate reader data
- **Normalizer**: The module responsible for converting raw viability/fluorescence readings into percentage values relative to positive and negative controls
- **Curve_Fitter**: The module responsible for fitting 4PL regression models to normalized dose-response data and extracting IC50 values
- **Chart_Renderer**: The module responsible for rendering interactive sigmoidal dose-response curve visualizations
- **Upload_Zone**: The drag-and-drop interface component where users provide CSV files for processing
- **Plate_Reader_Data**: Raw experimental data from a microplate reader containing drug concentrations and corresponding cell viability or fluorescence measurements
- **Hill_Slope**: The steepness of the dose-response curve at the IC50 point, one of the four parameters in the 4PL model
- **R_Squared**: The coefficient of determination indicating how well the 4PL model fits the observed data

## Requirements

### Requirement 1: CSV File Upload

**User Story:** As an oncology researcher, I want to upload my plate reader CSV files via drag-and-drop, so that I can quickly begin IC50 analysis without manual data entry.

#### Acceptance Criteria

1. THE Upload_Zone SHALL accept files exclusively through drag-and-drop interaction or a file browser dialog
2. WHEN a file is dropped onto the Upload_Zone, THE CSV_Parser SHALL validate that the file has a .csv extension
3. WHEN a file with a non-.csv extension is dropped, THE Upload_Zone SHALL display an error message stating the accepted file format
4. THE Upload_Zone SHALL process files entirely on the client side without transmitting data to a server
5. WHEN a valid CSV file is uploaded, THE CSV_Parser SHALL parse the file contents within 2 seconds for files up to 10MB in size
6. THE Upload_Zone SHALL display a visual indicator distinguishing between idle, drag-hover, processing, and error states

### Requirement 2: CSV Parsing and Validation

**User Story:** As an oncology researcher, I want the system to automatically parse and validate my CSV data, so that I can trust the downstream IC50 calculations are based on correct input.

#### Acceptance Criteria

1. WHEN a CSV file is parsed, THE CSV_Parser SHALL identify columns for drug concentration and cell viability/fluorescence values
2. WHEN the CSV file lacks required columns, THE CSV_Parser SHALL return a descriptive error identifying the missing columns
3. WHEN a row contains non-numeric values in concentration or viability columns, THE CSV_Parser SHALL exclude that row and report the number of excluded rows to the user
4. THE CSV_Parser SHALL accept concentration values in any numeric format including scientific notation
5. WHEN the CSV file contains fewer than 4 valid data points, THE CSV_Parser SHALL return an error stating that insufficient data points are available for curve fitting
6. THE CSV_Parser SHALL preserve the original data precision without rounding during parsing

### Requirement 3: Data Normalization

**User Story:** As an oncology researcher, I want my raw viability data normalized to controls, so that I can compare results across different experiments and plate readers.

#### Acceptance Criteria

1. WHEN parsed data is available, THE Normalizer SHALL calculate percentage viability relative to positive control (100% viability) and negative control (0% viability) values
2. WHEN control values are not explicitly labeled in the CSV, THE Normalizer SHALL allow the user to specify which rows or concentration values represent positive and negative controls
3. THE Normalizer SHALL compute normalized viability using the formula: ((sample - negative_control) / (positive_control - negative_control)) * 100
4. WHEN the positive control value equals the negative control value, THE Normalizer SHALL return an error indicating that controls are indistinguishable
5. THE Normalizer SHALL retain normalized values that fall outside the 0-100% range without clamping, as these represent valid experimental observations

### Requirement 4: 4-Parameter Logistic Regression and IC50 Calculation

**User Story:** As an oncology researcher, I want the IC50 calculated using a standard 4PL regression model, so that my results are scientifically rigorous and comparable to published literature.

#### Acceptance Criteria

1. WHEN normalized data is available, THE Curve_Fitter SHALL fit a 4-parameter logistic model to the dose-response data
2. THE Curve_Fitter SHALL estimate all four parameters: Top (maximum response), Bottom (minimum response), IC50 (inflection point), and Hill_Slope (curve steepness)
3. THE Curve_Fitter SHALL use a nonlinear least-squares optimization algorithm to minimize residuals between observed and predicted values
4. WHEN the optimization algorithm fails to converge within 1000 iterations, THE Curve_Fitter SHALL return an error indicating that the model could not be fitted to the data
5. THE Curve_Fitter SHALL report the R_Squared value as a goodness-of-fit metric for the resulting model
6. THE Curve_Fitter SHALL compute the IC50 value in the same concentration units as the input data
7. WHEN the computed IC50 falls outside the tested concentration range, THE Curve_Fitter SHALL flag the result with a warning indicating extrapolation

### Requirement 5: Dose-Response Curve Visualization

**User Story:** As an oncology researcher, I want to see an interactive sigmoidal dose-response curve, so that I can visually assess the quality of the fit and identify potential outliers.

#### Acceptance Criteria

1. WHEN a 4PL model is successfully fitted, THE Chart_Renderer SHALL display the Dose_Response_Curve with drug concentration on a logarithmic x-axis and normalized viability percentage on the y-axis
2. THE Chart_Renderer SHALL plot individual data points as distinct markers overlaid on the fitted sigmoidal curve
3. THE Chart_Renderer SHALL render the fitted 4PL curve as a smooth line with a minimum of 100 interpolated points across the concentration range
4. THE Chart_Renderer SHALL display the calculated IC50 value as an annotated point or line on the curve
5. WHEN a user hovers over a data point, THE Chart_Renderer SHALL display a tooltip showing the exact concentration and viability values
6. THE Chart_Renderer SHALL label axes with appropriate units and include a descriptive chart title
7. THE Chart_Renderer SHALL support zooming and panning interactions for detailed inspection of curve regions

### Requirement 6: Results Summary Output

**User Story:** As an oncology researcher, I want a clear summary of the fitted parameters and IC50 value, so that I can record and report my findings.

#### Acceptance Criteria

1. WHEN curve fitting is complete, THE system SHALL display a results panel showing the IC50 value, Hill_Slope, Top, Bottom, and R_Squared values
2. THE system SHALL display all parameter values with 4 significant figures
3. THE system SHALL display the IC50 value with its corresponding concentration unit
4. WHEN the R_Squared value is below 0.8, THE system SHALL display a warning indicating a poor model fit
5. THE system SHALL provide an option to export the results summary and fitted curve as a PNG image

### Requirement 7: User Interface Design

**User Story:** As an oncology researcher, I want a professional, trustworthy interface, so that I have confidence in the tool and can focus on interpreting scientific results.

#### Acceptance Criteria

1. THE system SHALL use a minimalist layout with generous whitespace separating functional sections
2. THE system SHALL use a clean sans-serif typeface with a clear typographic hierarchy for headings, labels, and data values
3. THE system SHALL apply subtle gradient motifs as accent elements without obscuring scientific data or chart readability
4. THE system SHALL maintain a consistent color palette across all interface components
5. THE system SHALL be fully responsive and usable on viewport widths from 768px to 2560px
6. THE system SHALL meet WCAG 2.1 Level AA contrast requirements for all text and interactive elements

### Requirement 8: Error Handling and User Feedback

**User Story:** As an oncology researcher, I want clear error messages when something goes wrong, so that I can correct my input and successfully complete my analysis.

#### Acceptance Criteria

1. IF a file upload fails, THEN THE system SHALL display a specific error message describing the failure reason
2. IF the CSV_Parser encounters an unrecoverable format error, THEN THE system SHALL suggest the expected CSV format with example column headers
3. IF the Curve_Fitter fails to converge, THEN THE system SHALL suggest possible causes such as insufficient data range or non-sigmoidal data
4. THE system SHALL display all error messages in plain language without exposing technical stack traces
5. WHEN an error occurs at any processing stage, THE system SHALL allow the user to upload a new file without refreshing the page

### Requirement 9: Client-Side Processing and Deployment

**User Story:** As a development team, I want all computation to run client-side in a Next.js application, so that the tool can be deployed to Vercel with zero configuration and no backend infrastructure.

#### Acceptance Criteria

1. THE system SHALL perform all CSV parsing, normalization, curve fitting, and visualization computations within the browser
2. THE system SHALL not transmit uploaded file data or computed results to any external server
3. THE system SHALL be deployable to Vercel using the default Next.js build configuration without additional server-side infrastructure
4. THE system SHALL load and become interactive within 3 seconds on a standard broadband connection for the initial page load
5. THE system SHALL function correctly in the latest stable versions of Chrome, Firefox, Safari, and Edge browsers
