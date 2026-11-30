import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Play, SlidersHorizontal } from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import { runPolicySimulation } from "../../services/policySimulationService";


const initialInputs = {
  bed_increase_pct: 10,
  doctor_increase_pct: 10,
  nurse_increase_pct: 10,
  icu_capacity_increase_pct: 10,
  ed_improvement_pp: 5,
  waiting_reduction_pct: 10,
};


const metrics = [
  {
    key: "beds_per_1000",
    label: "Hospital beds",
    unit: "per 1,000",
  },
  {
    key: "icu_occupancy_pct",
    label: "ICU occupancy",
    unit: "%",
  },
  {
    key: "ed_4hr_pct",
    label: "Emergency 4-hour performance",
    unit: "%",
  },
  {
    key: "elective_wait_weeks",
    label: "Elective waiting time",
    unit: "weeks",
  },
  {
    key: "doctors_per_1000",
    label: "Doctors",
    unit: "per 1,000",
  },
  {
    key: "nurses_per_1000",
    label: "Nurses",
    unit: "per 1,000",
  },
];


const controls = [
  {
    key: "bed_increase_pct",
    label: "Hospital bed expansion",
    description: "Increase hospital bed availability by this percentage.",
    unit: "%",
  },
  {
    key: "doctor_increase_pct",
    label: "Doctor recruitment",
    description: "Increase doctor availability by this percentage.",
    unit: "%",
  },
  {
    key: "nurse_increase_pct",
    label: "Nurse recruitment",
    description: "Increase nurse availability by this percentage.",
    unit: "%",
  },
  {
    key: "icu_capacity_increase_pct",
    label: "ICU capacity expansion",
    description:
      "Increase ICU capacity while assuming patient demand remains unchanged.",
    unit: "%",
  },
  {
    key: "ed_improvement_pp",
    label: "Emergency service improvement",
    description:
      "Improve the percentage of emergency patients treated within four hours.",
    unit: "percentage points",
  },
  {
    key: "waiting_reduction_pct",
    label: "Waiting-list reduction",
    description: "Reduce elective waiting time by this percentage.",
    unit: "%",
  },
];


function displayValue(value, unit) {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "N/A";
  }

  return `${number.toFixed(2)} ${unit}`;
}


export default function PolicySimulation() {
  const { systems = [] } = useOutletContext();

  const [systemId, setSystemId] = useState("");
  const [inputs, setInputs] = useState(initialInputs);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


  useEffect(() => {
    if (systems.length > 0 && !systemId) {
      setSystemId(String(systems[0].system_id));
    }
  }, [systems, systemId]);


  function updateInput(key, value) {
    setInputs((current) => ({
      ...current,
      [key]: value,
    }));

    setResult(null);
  }


  async function handleSimulation(event) {
    event.preventDefault();

    setError("");
    setResult(null);

    if (!systemId) {
      setError("Please select a health system.");
      return;
    }

    setLoading(true);

    try {
      const response = await runPolicySimulation({
        system_id: Number(systemId),
        ...inputs,
      });

      setResult(response);
    } catch (err) {
      setError(
        err.message || "Unable to run the policy simulation."
      );
    } finally {
      setLoading(false);
    }
  }


  return (
    <div className="space-y-7">

      <PageHeader
        eyebrow="POLICY PLANNING AND SCENARIO ANALYSIS"
        title="Policy Simulation Centre"
        subtitle="Explore how changes in healthcare capacity and workforce assumptions may affect selected health system indicators."
      />


      <form onSubmit={handleSimulation} className="space-y-6">

        {/* Health System Selection */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal
              className="text-blue-600"
              size={20}
            />

            <h2 className="font-semibold text-slate-900">
              Select Health System
            </h2>
          </div>


          <select
            value={systemId}
            onChange={(event) => {
              setSystemId(event.target.value);
              setResult(null);
              setError("");
            }}
            disabled={systems.length === 0}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >

            <option value="">
              Select a health system
            </option>

            {systems.map((system) => (
              <option
                key={system.system_id}
                value={system.system_id}
              >
                {system.system_name} - {system.country_name}
              </option>
            ))}

          </select>


          {systems.length === 0 && (
            <p className="mt-2 text-sm text-amber-600">
              No accessible health systems are currently available.
            </p>
          )}

        </section>


        {/* Policy Assumptions */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="mb-5">

            <h2 className="font-semibold text-slate-900">
              Policy Assumptions
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Adjust the values below to construct a hypothetical policy
              scenario. All inputs range from 0 to 100.
            </p>

          </div>


          <div className="grid gap-5 md:grid-cols-2">

            {controls.map((control) => (

              <div
                key={control.key}
                className="rounded-xl border border-slate-200 p-4"
              >

                <label
                  htmlFor={control.key}
                  className="block text-sm font-semibold text-slate-800"
                >
                  {control.label}
                </label>


                <p className="mt-1 min-h-10 text-xs text-slate-500">
                  {control.description}
                </p>


                <div className="mt-3 flex items-center gap-3">

                  <input
                    id={control.key}
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={inputs[control.key]}
                    onChange={(event) =>
                      updateInput(
                        control.key,
                        Number(event.target.value)
                      )
                    }
                    className="w-full accent-blue-600"
                  />


                  <div className="min-w-24">

                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={inputs[control.key]}
                      onChange={(event) => {
                        const value = event.target.value;

                        if (value === "") {
                          updateInput(control.key, 0);
                          return;
                        }

                        updateInput(
                          control.key,
                          Math.min(
                            100,
                            Math.max(0, Number(value) || 0)
                          )
                        );
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-sm font-semibold outline-none focus:border-blue-500"
                    />

                  </div>

                </div>


                <p className="mt-2 text-xs text-slate-400">
                  {control.unit}
                </p>

              </div>

            ))}

          </div>


          <button
            type="submit"
            disabled={loading || !systemId}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >

            <Play size={16} />

            {loading
              ? "Running simulation..."
              : "Run Policy Simulation"}

          </button>

        </section>

      </form>


      {/* Error Message */}

      {error && (

        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>

      )}


      {/* Simulation Results */}

      {result && (

        <section className="space-y-5">

          {/* Selected System */}

          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">

            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
              Simulation Completed
            </p>


            <h2 className="mt-2 text-lg font-bold text-slate-900">
              {result.system.system_name}
            </h2>


            <p className="mt-1 text-sm text-slate-600">
              {result.system.country} - Performance baseline:{" "}
              {result.baseline_period.performance_quarter}
            </p>


            <p className="mt-1 text-xs text-slate-500">
              Workforce baseline year:{" "}
              {result.baseline_period.workforce_year || "N/A"}
            </p>

          </div>


          {/* Baseline and Scenario Comparison */}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 p-5">

              <h2 className="font-semibold text-slate-900">
                Baseline Versus Policy Scenario
              </h2>


              <p className="mt-1 text-sm text-slate-500">
                Compare recorded health system indicators with the
                values calculated from your selected assumptions.
              </p>

            </div>


            <div className="overflow-x-auto">

              <table className="w-full min-w-[600px] text-left text-sm">

                <thead className="bg-slate-50 text-xs uppercase text-slate-500">

                  <tr>
                    <th className="px-5 py-3">
                      Indicator
                    </th>

                    <th className="px-5 py-3">
                      Baseline
                    </th>

                    <th className="px-5 py-3">
                      Scenario
                    </th>
                  </tr>

                </thead>


                <tbody className="divide-y divide-slate-100">

                  {metrics.map((metric) => (

                    <tr key={metric.key}>

                      <td className="px-5 py-4 font-medium text-slate-800">
                        {metric.label}
                      </td>


                      <td className="px-5 py-4 text-slate-600">
                        {displayValue(
                          result.baseline[metric.key],
                          metric.unit
                        )}
                      </td>


                      <td className="px-5 py-4 font-semibold text-blue-700">
                        {displayValue(
                          result.scenario[metric.key],
                          metric.unit
                        )}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </div>


          {/* Methodology and Limitations */}

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">

            <h3 className="font-semibold text-amber-900">
              Methodology and Limitations
            </h3>


            <p className="mt-2 text-sm leading-6 text-amber-800">
              {result.methodology.disclaimer}
            </p>


            <p className="mt-2 text-sm leading-6 text-amber-800">
              These calculations use simplified assumptions. They do
              not model costs, implementation delays, changes in patient
              demand, or interactions between policies. The ICU calculation
              assumes patient demand remains unchanged while ICU capacity
              increases.
            </p>

          </div>

        </section>

      )}

    </div>
  );
}