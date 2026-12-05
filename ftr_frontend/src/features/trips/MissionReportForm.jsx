import { useReducer, useRef, useState } from "react";
import {
  createMissionReportValues,
  missionReportFields,
  missionReportReducer,
} from "./missionReportReducer";
import { AlertBanner } from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

function validate(values) {
  const errors = {};
  for (const name of ["startKm", "endKm", "fuelLitres"]) {
    if (
      values[name] === "" ||
      !Number.isFinite(Number(values[name])) ||
      Number(values[name]) < 0
    ) {
      errors[name] = "Saisissez une valeur numérique positive ou nulle.";
    }
  }
  if (
    !errors.startKm &&
    !errors.endKm &&
    Number(values.endKm) <= Number(values.startKm)
  ) {
    errors.endKm = "Le kilométrage d’arrivée doit être supérieur au départ.";
  }
  return errors;
}

export default function MissionReportForm({
  tripId,
  initialValues,
  onSubmit,
  isPending = false,
}) {
  const [state, dispatch] = useReducer(
    missionReportReducer,
    initialValues,
    (values) => ({ values: createMissionReportValues(values), errors: {} }),
  );
  const refs = useRef({});
  const [generalError, setGeneralError] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (isPending) return;
    setGeneralError("");
    setConfirmed(false);
    const errors = validate(state.values);
    if (Object.keys(errors).length) {
      dispatch({ type: "VALIDATION_FAILED", errors });
      const firstInvalid = missionReportFields.find((field) => errors[field]);
      refs.current[firstInvalid]?.focus();
      return;
    }
    try {
      const result = await onSubmit({
        startKm: Number(state.values.startKm),
        endKm: Number(state.values.endKm),
        fuelLitres: Number(state.values.fuelLitres),
        note: state.values.note,
      });
      dispatch({
        type: "RESET_FROM_SERVER",
        values: result?.trajet || result,
      });
      setConfirmed(true);
    } catch (error) {
      const source =
        error.fieldErrors && typeof error.fieldErrors === "object"
          ? error.fieldErrors
          : {};
      const names = {
        departureMileage: "startKm",
        arrivalMileage: "endKm",
        fuelConsumed: "fuelLitres",
        remarks: "note",
        startKm: "startKm",
        endKm: "endKm",
        fuelLitres: "fuelLitres",
        note: "note",
      };
      const mapped = Object.fromEntries(
        Object.entries(source)
          .filter(([key]) => names[key])
          .map(([key, value]) => [
            names[key],
            Array.isArray(value) ? value.join(" ") : String(value),
          ]),
      );
      if (!Object.keys(mapped).length && error.status === 400) {
        const message = error.message || "";
        if (/departure|départ/i.test(message)) mapped.startKm = message;
        else if (/arrival|arrivée|mileage|kilométrage/i.test(message))
          mapped.endKm = message;
        else if (/fuel|gasoil|carburant/i.test(message))
          mapped.fuelLitres = message;
      }
      if (Object.keys(mapped).length) {
        dispatch({ type: "SERVER_FIELD_ERRORS", errors: mapped });
      }
      setGeneralError(error.message || "Le relevé n’a pas pu être enregistré.");
    }
  };

  const fields = [
    ["startKm", "Kilométrage de départ (km)", "number"],
    ["endKm", "Kilométrage d’arrivée (km)", "number"],
    ["fuelLitres", "Gasoil consommé (L)", "number"],
    ["note", "Remarque", "text"],
  ];

  return (
    <form
      onSubmit={submit}
      className="space-y-4"
      aria-label="Relevé de fin de mission"
      data-trip-id={tripId}
    >
      {confirmed && (
        <AlertBanner variant="success" role="status">
          Relevé confirmé par le serveur.
        </AlertBanner>
      )}
      {generalError && (
        <AlertBanner variant="error" role="alert">
          {generalError}
        </AlertBanner>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {fields.slice(0, 3).map(([name, label, type]) => {
          const hasError = Boolean(state.errors[name]);
          return (
            <label key={name} className={uiClasses.label}>
              {label}
              <input
                ref={(node) => {
                  refs.current[name] = node;
                }}
                type={type}
                min="0"
                step="any"
                value={state.values[name]}
                onChange={(event) =>
                  dispatch({
                    type: "FIELD_CHANGED",
                    field: name,
                    value: event.target.value,
                  })
                }
                aria-invalid={hasError}
                aria-describedby={
                  hasError ? `${tripId}-${name}-error` : undefined
                }
                className={`${uiClasses.input} ${
                  hasError ? "border-red-400 focus:border-red-600" : ""
                }`}
              />
              {hasError && (
                <span
                  id={`${tripId}-${name}-error`}
                  className="mt-1.5 block text-xs font-normal text-red-700"
                  role="alert"
                >
                  {state.errors[name]}
                </span>
              )}
            </label>
          );
        })}
      </div>

      {(() => {
        const [name, label, type] = fields[3];
        const hasError = Boolean(state.errors[name]);
        return (
          <label className={uiClasses.label}>
            {label}
            <input
              ref={(node) => {
                refs.current[name] = node;
              }}
              type={type}
              value={state.values[name]}
              onChange={(event) =>
                dispatch({
                  type: "FIELD_CHANGED",
                  field: name,
                  value: event.target.value,
                })
              }
              aria-invalid={hasError}
              aria-describedby={
                hasError ? `${tripId}-${name}-error` : undefined
              }
              className={`${uiClasses.input} ${
                hasError ? "border-red-400 focus:border-red-600" : ""
              }`}
            />
            {hasError && (
              <span
                id={`${tripId}-${name}-error`}
                className="mt-1.5 block text-xs font-normal text-red-700"
                role="alert"
              >
                {state.errors[name]}
              </span>
            )}
          </label>
        );
      })()}

      <div className="pt-1">
        <button disabled={isPending} className={uiClasses.btnPrimary}>
          {isPending ? "Envoi…" : "Envoyer le relevé"}
        </button>
      </div>
    </form>
  );
}
