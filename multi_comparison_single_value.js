looker.plugins.visualizations.add({
  id: "multi_comparison_single_value",
  label: "Single Value + Multi Comparison",
  options: {
    title_override: {
      type: "string",
      label: "Title Override",
      default: "",
      order: 1,
      placeholder: "e.g. Orders"
    },
    positive_is_good: {
      type: "boolean",
      label: "Positive change is good (green)",
      default: true,
      order: 2
    }
  },

  create: function(element, config) {
    element.innerHTML = "";

    var style = document.createElement("style");
    style.innerHTML = `
      .mcv-wrapper {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        width: 100%;
        font-family: inherit;
        padding: 8px;
        box-sizing: border-box;
        text-align: center;
      }
      .mcv-title {
        font-size: 0.85em;
        color: #888;
        margin-bottom: 4px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .mcv-main-value {
        font-size: 2.4em;
        font-weight: 700;
        color: #333;
        line-height: 1.1;
        margin-bottom: 10px;
      }
      .mcv-comparisons {
        display: flex;
        flex-direction: row;
        gap: 12px;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
      }
      .mcv-comparison-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        font-size: 0.78em;
      }
      .mcv-comparison-value {
        font-weight: 600;
        font-size: 1.1em;
      }
      .mcv-comparison-label {
        color: #999;
        font-size: 0.85em;
        margin-top: 1px;
      }
      .mcv-positive { color: #3cb371; }
      .mcv-negative { color: #e05252; }
      .mcv-neutral  { color: #999; }
      .mcv-divider {
        width: 1px;
        height: 28px;
        background: #ddd;
      }
    `;
    element.appendChild(style);

    var wrapper = document.createElement("div");
    wrapper.className = "mcv-wrapper";
    wrapper.id = "mcv-wrapper";
    element.appendChild(wrapper);
  },

  updateAsync: function(data, element, config, queryResponse, details, done) {
    var wrapper = document.getElementById("mcv-wrapper");
    if (!wrapper) { done(); return; }
    wrapper.innerHTML = "";

    if (!data || data.length === 0) {
      wrapper.innerHTML = "<div style='color:#999;font-size:0.9em;'>No data</div>";
      done();
      return;
    }

    // ── Field name mapping ────────────────────────────────────────────────────
    // These match the column names from your Explore query.
    // Main measure: "Number of Delivered Orders"
    //   → Looker field key: order_descriptors.number_of_delivered_orders
    // Table calcs: "DoD", "vs LW", "vs LY"
    //   → Looker field keys: calculation_dod, calculation_vs_lw, calculation_vs_ly
    //   (Looker slugifies custom field names — adjust below if yours differ)

    var fields = queryResponse.fields;
    var allFields = []
      .concat(fields.measures || [])
      .concat(fields.dimensions || [])
      .concat(fields.table_calculations || []);

    // Helper: find a field by matching label (case-insensitive, trimmed)
    function findField(labelSubstring) {
      return allFields.find(function(f) {
        return f.label_short
          ? f.label_short.toLowerCase().indexOf(labelSubstring.toLowerCase()) > -1
          : f.name.toLowerCase().indexOf(labelSubstring.toLowerCase()) > -1;
      });
    }

    var mainField = findField("Number of Delivered Orders");
    var dodField  = findField("DoD");
    var wowField  = findField("vs LW");
    var yoyField  = findField("vs LY");

    var row = data[data.length - 1]; // Most recent row

    // ── Render main value ─────────────────────────────────────────────────────
    var title = config.title_override || (mainField ? mainField.label_short : "Value");
    var mainRaw = mainField ? row[mainField.name] : null;
    var mainRendered = mainRaw
      ? (mainRaw.rendered || mainRaw.value || "—")
      : "—";

    var titleEl = document.createElement("div");
    titleEl.className = "mcv-title";
    titleEl.textContent = title;
    wrapper.appendChild(titleEl);

    var mainEl = document.createElement("div");
    mainEl.className = "mcv-main-value";
    mainEl.textContent = mainRendered;
    wrapper.appendChild(mainEl);

    // ── Render comparisons ────────────────────────────────────────────────────
    var comparisons = [
      { field: dodField, label: "DoD" },
      { field: wowField, label: "vs LW" },
      { field: yoyField, label: "vs LY" }
    ];

    var positiveIsGood = config.positive_is_good !== false;

    var compWrapper = document.createElement("div");
    compWrapper.className = "mcv-comparisons";

    comparisons.forEach(function(comp, i) {
      // Divider between items
      if (i > 0) {
        var div = document.createElement("div");
        div.className = "mcv-divider";
        compWrapper.appendChild(div);
      }

      var item = document.createElement("div");
      item.className = "mcv-comparison-item";

      var valEl = document.createElement("div");
      valEl.className = "mcv-comparison-value";

      var labelEl = document.createElement("div");
      labelEl.className = "mcv-comparison-label";
      labelEl.textContent = comp.label;

      if (!comp.field || !row[comp.field.name]) {
        valEl.textContent = "—";
        valEl.classList.add("mcv-neutral");
      } else {
        var raw = row[comp.field.name].value;
        var pct = parseFloat(raw);
        var arrow = pct > 0 ? "▲" : pct < 0 ? "▼" : "";
        var formatted = arrow + " " + Math.abs(pct * 100).toFixed(2) + "%";
        valEl.textContent = formatted;

        if (pct === 0) {
          valEl.classList.add("mcv-neutral");
        } else if ((pct > 0) === positiveIsGood) {
          valEl.classList.add("mcv-positive");
        } else {
          valEl.classList.add("mcv-negative");
        }
      }

      item.appendChild(valEl);
      item.appendChild(labelEl);
      compWrapper.appendChild(item);
    });

    wrapper.appendChild(compWrapper);
    done();
  }
});
