(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const number = (id) => {
    const value = Number(byId(id)?.value);
    return Number.isFinite(value) ? value : NaN;
  };
  const money = (value) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  const show = (id, message, valid = true) => {
    const output = byId(id);
    output.textContent = message;
    output.classList.toggle("has-result", valid);
  };
  const positive = (...values) => values.every((v) => Number.isFinite(v) && v >= 0);
  document.querySelectorAll("[data-calc]").forEach((button) => {
    button.addEventListener("click", () => {
      switch (button.dataset.calc) {
        case "tax": {
          const amount = number("tax-amount"), rate = number("tax-rate"), mode = byId("tax-mode").value;
          if (!positive(amount, rate) || rate > 100) return show("tax-result", "Enter a valid amount and a tax rate between 0 and 100%.", false);
          const tax = mode === "add" ? amount * rate / 100 : amount * rate / (100 + rate);
          const base = mode === "add" ? amount : amount - tax;
          const total = mode === "add" ? amount + tax : amount;
          return show("tax-result", mode === "add" ? `Tax: ${money(tax)} · Total including tax: ${money(total)}` : `Tax included: ${money(tax)} · Net amount: ${money(base)} · Gross amount: ${money(total)}`);
        }
        case "margin": {
          const cost = number("margin-cost"), price = number("margin-price");
          if (!positive(cost, price) || price <= 0) return show("margin-result", "Enter valid costs and a selling price greater than zero.", false);
          const profit = price - cost, margin = profit / price * 100;
          return show("margin-result", `Gross profit: ${money(profit)} · Profit margin: ${margin.toFixed(2)}%${profit < 0 ? " · This is a loss." : ""}`);
        }
        case "markup": {
          const cost = number("markup-cost"), rate = number("markup-rate");
          if (!positive(cost, rate)) return show("markup-result", "Enter valid non-negative cost and markup values.", false);
          const added = cost * rate / 100;
          return show("markup-result", `Markup amount: ${money(added)} · Suggested selling price: ${money(cost + added)}`);
        }
        case "project": {
          const people = number("project-people"), hours = number("project-hours"), rate = number("project-rate");
          if (!positive(people, hours, rate) || people < 1 || !Number.isInteger(people)) return show("project-result", "Enter at least one team member and valid hours and hourly cost.", false);
          return show("project-result", `Total effort: ${money(people * hours)} person-hours · Estimated labour cost: ${money(people * hours * rate)}`);
        }
        case "rate": {
          const income = number("rate-income"), hours = number("rate-hours");
          if (!positive(income, hours) || hours <= 0) return show("rate-result", "Enter a target income and billable hours greater than zero.", false);
          return show("rate-result", `Required hourly rate: ${money(income / hours)} per billable hour`);
        }
      }
    });
  });
  const year = byId("year");
  if (year) year.textContent = new Date().getFullYear();
})();