<table cellpadding="12">
  <tr>
    <td width="65%" valign="top" align="left">
      <h2>🐾 Petopia - Pet Food Optimization System</h2>
      <p>
        An interactive pet food optimization application that uses
        Linear Programming and the Simplex Method to determine
        optimal production quantities while maximizing profit
        and satisfying resource constraints.
      </p>
    </td>
    <td width="35%" valign="top" align="right">
      <img src="images/hello.jpg" width="220" alt="Petopia" />
    </td>
  </tr>
</table>

## 📌 Project Overview

Petopia is an optimization-based application designed to help pet food manufacturers make better production decisions.

The system allows users to:
- Define available raw materials and their quantities.
- Specify pet food products and their resource requirements.
- Set profit coefficients for each product.
- Solve the Linear Programming model using the Simplex Method.
- Visualize the optimal production plan and its corresponding profit.
- Follow the optimization process through the generated Simplex tableaus.

## 🖥️ Application Interface

The application provides an interactive interface for entering optimization data and viewing the results.

<p align="center">
  <img src="images/main-interface-1.jpeg" width="260" />
  <img src="images/main-interface-2.jpeg" width="260" />
  <img src="images/main-interface-3.jpeg" width="260" />
</p>

## 📊 Dashboard

The dashboard presents the optimization results in a clear and organized way, helping users understand the recommended production quantities and resource utilization.

<p align="center">
  <img src="images/result-dashboard-1.jpeg" width="260" />
  <img src="images/result-dashboard-1.jpeg" width="260" />
</p>

## ⚙️ Optimization Steps

Petopia uses the **Simplex Method** to solve the formulated Linear Programming problem.

The optimization process includes:

1. Formulating the Linear Programming model.
2. Defining the decision variables.
3. Constructing the objective function.
4. Adding resource constraints.
5. Converting inequalities into equations using Slack Variables.
6. Constructing the initial Simplex tableau.
7. Selecting the entering and leaving variables.
8. Performing pivot operations.
9. Repeating the iterations until the optimality condition is satisfied.
10. Displaying the optimal solution.

## Mathematical Model

### 1. Objective Function

The objective is to maximize the total profit:

**Maximize Z = c₁x₁ + c₂x₂ + ... + cₙxₙ**

Where:

- xⱼ: Production quantity of product j.
- cⱼ: Profit per unit of product j.
- Z: Total profit to be maximized.

The unit profit is calculated as:

**cⱼ = Selling Priceⱼ − Variable Costⱼ**

### 2. Subject to Constraints

Each raw material has a limited available quantity:

**a₁₁x₁ + a₁₂x₂ + ... + a₁ₙxₙ ≤ b₁**

**a₂₁x₁ + a₂₂x₂ + ... + a₂ₙxₙ ≤ b₂**

**⋮**

**aₘ₁x₁ + aₘ₂x₂ + ... + aₘₙxₙ ≤ bₘ**

Where:

- aᵢⱼ: Amount of resource i required per unit of product j.
- bᵢ: Available quantity of resource i.
- m: Number of resource constraints.
- n: Number of decision variables.

### 3. Non-Negativity Constraints

**x₁, x₂, ..., xₙ ≥ 0**

### 4. Standard Form (Slack Variables)

To convert the ≤ constraints into equations, Slack Variables are introduced:

**aᵢ₁x₁ + aᵢ₂x₂ + ... + aᵢₙxₙ + sᵢ = bᵢ**

**sᵢ ≥ 0**

Where sᵢ represents the unused amount of resource i.

## Example of a Linear Programming Model

**Maximize:**

**Z = 4x₁ + 3x₂**

**Subject to:**

**2x₁ + x₂ ≤ 10**

**x₁ + 2x₂ ≤ 8**

**x₁ ≤ 4**

**x₁, x₂ ≥ 0**
### Simplex Iterations

The following screenshots demonstrate the optimization process and the changes in the Simplex tableau during the iterations.

<p align="center">
  <img src="images/simplex-steps-1.jpeg" width="260" />
  <img src="images/simplex-steps-2.jpeg" width="260" />
  <img src="images/simplex-steps-3.jpeg" width="260" />
  <img src="images/simplex-steps-4.jpeg" width="260" />
  <img src="images/simplex-steps-5.jpeg" width="260" />
  <img src="images/simplex-steps-6.jpeg" width="260" />
</p>

## 🧠 Algorithm

The project implements the **Standard Simplex Algorithm** using Python.

The solver handles:

- Initial Simplex tableau construction.
- Slack variable introduction.
- Entering variable selection.
- Leaving variable selection using the minimum ratio test.
- Pivot element calculation.
- Row operations to update the tableau.
- Optimality checking.
- Optimal solution extraction.

## 🛠️ Technologies Used

- **Python** – Core programming language.
- **Flask** – Backend application framework.
- **HTML5** – Interface structure.
- **CSS3** – Interface styling.
- **JavaScript** – Interactive frontend functionality.
- **Linear Programming** – Mathematical optimization model.
- **Simplex Method** – Optimization algorithm.

## 📁 Project Structure

```text
Petopia/
│
├── Petopia/
│   ├── algo/
│   ├── gui/
│   ├── app.py
│   └── requirements.txt
│
├── images/
│   ├── main-interface-1.jpeg
│   ├── main-interface-2.jpeg
│   ├── main-interface-3.jpeg
│   ├── dashboard-1.jpeg
│   ├── dashboard-2.jpeg
│   ├── dashboard-3.jpeg
│   ├── steps-1.jpeg
│   ├── steps-2.jpeg
│   └── ...
│
└── README.md
```

## 🚀 Installation and Setup

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
```

### 2. Navigate to the project directory

```bash
cd Petopia
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the application

```bash
python app.py
```

### 5. Open the application

Open your browser and navigate to:

```text
http://127.0.0.1:5000
```

## ⚠️ Limitations

- The current implementation focuses on continuous Linear Programming problems.
- The implemented Simplex solver supports constraints in the `≤` form through Slack Variables.
- Decision variables are assumed to be non-negative.
- Integer programming and binary decision variables are not currently supported.

## 🎯 Project Objectives

- Apply Operations Research concepts to a practical real-world problem.
- Implement the Simplex Method programmatically.
- Connect mathematical optimization with an interactive graphical interface.
- Present optimization results in an understandable and accessible format.

## 👩‍💻 Contributors

Developed as an academic project as part of the **Operations Research** course at **October 6 University**.

---

<p align="center">
  <b>Petopia – Smarter Decisions, Better Nutrition! 🐾</b>
</p>
