(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const number = (id) => {
    const raw = byId(id)?.value;
    if (raw == null || raw.trim() === "") return NaN;
    const value = Number(raw);
    return Number.isFinite(value) ? value : NaN;
  };
  const value = (id) => (byId(id)?.value || "").trim();
  const money = (n) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(n);
  const show = (id, message, valid = true) => {
    const output = byId(id);
    if (!output) return;
    output.textContent = message;
    output.classList.toggle("has-result", valid);
  };
  const positive = (...values) => values.every((v) => Number.isFinite(v) && v >= 0);
  const required = (...values) => values.every((v) => String(v ?? "").trim().length > 0);
  const dateOnly = (raw) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    const [y,m,d] = raw.split("-").map(Number);
    const date = new Date(Date.UTC(y,m-1,d));
    return date.getUTCFullYear()===y && date.getUTCMonth()===m-1 && date.getUTCDate()===d ? date : null;
  };
  const iso = (date) => date.toISOString().slice(0,10);
  const addBusinessDays = (start, count) => {
    const d = new Date(start);
    let added = 0;
    while (added < count) {
      const day = d.getUTCDay();
      if (day !== 0 && day !== 6) added++;
      if (added < count) d.setUTCDate(d.getUTCDate()+1);
    }
    return d;
  };
  const handlers = {
    tax() {
      const amount=number("tax-amount"), rate=number("tax-rate"), mode=value("tax-mode");
      if(!positive(amount,rate)||rate>100) return show("tax-result","Enter a valid amount and a tax rate between 0 and 100%.",false);
      const tax=mode==="add"?amount*rate/100:amount*rate/(100+rate);
      const base=mode==="add"?amount:amount-tax, total=mode==="add"?amount+tax:amount;
      show("tax-result",mode==="add"?`Tax — ${money(tax)} · Total including tax — ${money(total)}`:`Tax included — ${money(tax)} · Net amount — ${money(base)} · Gross amount — ${money(total)}`);
    },
    margin() {
      const cost=number("margin-cost"), price=number("margin-price");
      if(!positive(cost,price)||price<=0) return show("margin-result","Enter valid costs and a selling price greater than zero.",false);
      const profit=price-cost, margin=profit/price*100;
      show("margin-result",`Gross profit — ${money(profit)} · Profit margin — ${margin.toFixed(2)}%${profit<0?" · This is a loss.":""}`);
    },
    markup() {
      const cost=number("markup-cost"), rate=number("markup-rate");
      if(!positive(cost,rate)) return show("markup-result","Enter valid non-negative cost and markup values.",false);
      const added=cost*rate/100;
      show("markup-result",`Markup amount — ${money(added)} · Suggested selling price — ${money(cost+added)}`);
    },
    project() {
      const people=number("project-people"), hours=number("project-hours"), rate=number("project-rate");
      if(!positive(people,hours,rate)||people<1||!Number.isInteger(people)) return show("project-result","Enter at least one team member and valid hours and hourly cost.",false);
      show("project-result",`Total effort — ${money(people*hours)} person-hours · Estimated labour cost — ${money(people*hours*rate)}`);
    },
    rate() {
      const income=number("rate-income"), hours=number("rate-hours");
      if(!positive(income,hours)||hours<=0) return show("rate-result","Enter a target income and billable hours greater than zero.",false);
      show("rate-result",`Required hourly rate — ${money(income/hours)} per billable hour`);
    },
    breakeven() {
      const fixed=number("be-fixed"), price=number("be-price"), variable=number("be-variable");
      if(!positive(fixed,price,variable)||price<=variable) return show("be-result","Enter valid costs and a selling price greater than variable cost.",false);
      const units=fixed/(price-variable);
      show("be-result",`Contribution per unit — ${money(price-variable)} · Break-even volume — ${Math.ceil(units)} units · Break-even sales — ${money(Math.ceil(units)*price)}`);
    },
    emi() {
      const principal=number("emi-principal"), annual=number("emi-rate"), years=number("emi-years");
      if(!positive(principal,annual,years)||principal<=0||years<=0) return show("emi-result","Enter a loan amount and a positive loan term. Interest rate cannot be negative.",false);
      const months=Math.round(years*12), rate=annual/1200;
      const payment=rate===0?principal/months:principal*rate/(1-Math.pow(1+rate,-months));
      show("emi-result",`Estimated monthly payment — ${money(payment)} · Total paid — ${money(payment*months)} · Total interest — ${money(payment*months-principal)}`);
    },
    salary() {
      const gross=number("salary-gross"), deductions=number("salary-deductions");
      if(!positive(gross,deductions)||deductions>gross) return show("salary-result","Enter valid amounts. Deductions cannot exceed gross salary.",false);
      show("salary-result",`Estimated take-home — ${money(gross-deductions)} per month · Deductions — ${(deductions/gross*100||0).toFixed(1)}% of gross`);
    },
    workdays() {
      const start=dateOnly(value("work-start")), end=dateOnly(value("work-end"));
      if(!start||!end||end<start) return show("workdays-result","Enter valid dates and ensure the end date is on or after the start date.",false);
      let count=0, d=new Date(start);
      while(d<=end){const day=d.getUTCDay();if(day!==0&&day!==6)count++;d.setUTCDate(d.getUTCDate()+1);}
      show("workdays-result",`${count} weekdays between the selected dates, inclusive. Public holidays are not excluded.`);
    },
    timeline() {
      const start=dateOnly(value("timeline-start")), days=number("timeline-days");
      if(!start||!Number.isInteger(days)||days<1) return show("timeline-result","Enter a valid start date and a whole number of working days.",false);
      show("timeline-result",`Estimated finish date — ${iso(addBusinessDays(start,days))}. Weekends are excluded. Public holidays are not.`);
    },
    capacity() {
      const people=number("capacity-people"), hours=number("capacity-hours"), util=number("capacity-util");
      if(!positive(people,hours,util)||people<1||!Number.isInteger(people)||util>100) return show("capacity-result","Enter a whole team size and valid hours and utilisation from 0 to 100%.",false);
      show("capacity-result",`Gross capacity — ${money(people*hours)} hours/week · Planned productive capacity — ${money(people*hours*util/100)} hours/week`);
    },
    raid() {
      const type=value("raid-type"), title=value("raid-title"), owner=value("raid-owner"), action=value("raid-action");
      if(!required(title,owner,action)) return show("raid-result","Complete the title, owner and next action.",false);
      show("raid-result",`${type.toUpperCase()} | ${title} | Owner — ${owner} | Next action — ${action}`);
    },
    rag() {
      const name=value("rag-name"), status=value("rag-status"), progress=number("rag-progress");
      if(!required(name)||!Number.isFinite(progress)||progress<0||progress>100) return show("rag-result","Enter a project name and progress between 0 and 100%.",false);
      show("rag-result",`PROJECT STATUS — ${name}\nOverall — ${status} | Progress — ${progress}%\nHighlights — ${value("rag-highlights")||"Not provided"}\nRisks / blockers — ${value("rag-risks")||"None recorded"}\nNext steps — ${value("rag-next")||"Not provided"}`);
    },
    minutes() {
      const title=value("minutes-title");
      if(!required(title)) return show("minutes-result","Enter a meeting title before generating the minutes.",false);
      show("minutes-result",`MEETING MINUTES\nMeeting — ${title}\nDate — ${value("minutes-date")||"Not specified"}\nAttendees — ${value("minutes-attendees")||"Not recorded"}\n\nDISCUSSION\n${value("minutes-notes")||"No notes entered"}\n\nDECISIONS\n${value("minutes-decisions")||"None recorded"}\n\nACTIONS & OWNERS\n${value("minutes-actions")||"None recorded"}`);
    },
    cvcheck() {
      const cv=value("cv-text").toLowerCase(), terms=value("cv-keywords").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
      if(!required(cv)||terms.length===0) return show("cv-result","Paste CV text and enter at least one comma-separated job keyword.",false);
      const unique=[...new Set(terms)], matched=unique.filter(term=>cv.includes(term));
      show("cv-result",`Keyword coverage — ${matched.length}/${unique.length} (${Math.round(matched.length/unique.length*100)}%). Matched — ${matched.join(", ")||"None"} . Missing — ${unique.filter(x=>!matched.includes(x)).join(", ")||"None"}.`);
    },
    seotitle() {
      const title=value("seo-title"), brand=value("seo-brand");
      if(!required(title)) return show("seo-title-result","Enter a page title.",false);
      const full=title+brand;
      show("seo-title-result",`Preview — ${full} · ${full.length} characters. Search display may vary by device and query.`);
    },
    metadesc() {
      const description=value("meta-description");
      if(!required(description)) return show("meta-result","Enter a meta description.",false);
      show("meta-result",`${description.length} characters. Preview — ${description}`);
    },
    social() {
      const platform=value("social-platform"), topic=value("social-topic"), cta=value("social-cta");
      if(!required(topic)) return show("social-result","Enter the topic or announcement first.",false);
      const draft=platform==="LinkedIn"?`A useful update from our team — ${topic}.\n\nWhat has your experience been? Share your thoughts below.\n\n${cta||"Follow for more practical insights."}`: `${topic}\n\nSmall steps can create meaningful progress.\n\n${cta||"Tell us what you think."}`;
      show("social-result",draft);
    },
    utm() {
      const raw=value("utm-url"), source=value("utm-source"), medium=value("utm-medium"), campaign=value("utm-campaign");
      if(!required(raw,source,medium,campaign)) return show("utm-result","Complete the destination URL, source, medium and campaign.",false);
      try {
        const url=new URL(raw);
        if(!["http:","https:"].includes(url.protocol)) throw new Error("scheme");
        url.searchParams.set("utm_source",source);url.searchParams.set("utm_medium",medium);url.searchParams.set("utm_campaign",campaign);
        show("utm-result",url.toString());
      } catch { show("utm-result","Enter a valid http or https destination URL.",false); }
    }
  };
  document.querySelectorAll("[data-calc]").forEach(button=>{
    button.addEventListener("click",()=>{const fn=handlers[button.dataset.calc];if(fn)fn();});
  });
  const checks=[...document.querySelectorAll(".launch-check")];
  const updateChecklist=()=>show("checklist-result",`${checks.filter(x=>x.checked).length} of ${checks.length} checks complete.`);
  checks.forEach(check=>check.addEventListener("change",updateChecklist));
  const year=byId("year");if(year)year.textContent=new Date().getFullYear();
})();