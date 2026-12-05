export const missionReportFields = ["startKm", "endKm", "fuelLitres", "note"];
export const createMissionReportValues = (values = {}) => ({
  startKm: values.startKm ?? values.departureMileage ?? "",
  endKm: values.endKm ?? values.arrivalMileage ?? "",
  fuelLitres: values.fuelLitres ?? values.fuelConsumed ?? "",
  note: values.note ?? values.remarks ?? "",
});
export function missionReportReducer(state, action) {
  switch (action.type) {
    case "FIELD_CHANGED": return { ...state, values: { ...state.values, [action.field]: action.value }, errors: { ...state.errors, [action.field]: undefined } };
    case "VALIDATION_FAILED": return { ...state, errors: action.errors };
    case "SERVER_FIELD_ERRORS": return { ...state, errors: action.errors };
    case "RESET_FROM_SERVER": return { values: createMissionReportValues(action.values), errors: {} };
    default: return state;
  }
}
