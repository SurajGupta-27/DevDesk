// Turn a Mongoose ValidationError or CastError into a short, safe
// message for the client. Mongoose's own messages include model names,
// field paths and the submitted value, so we never send them as-is.
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const getValidationMessage = (error) => {
  // A ValidationError holds one error per invalid field: report the first
  const fieldError =
    error.name === "ValidationError"
      ? Object.values(error.errors)[0]
      : error;

  const field = fieldError?.path || "input";
  const props = fieldError?.properties || {};

  switch (fieldError?.kind) {
    case "required":
      return `${capitalize(field)} is required`;
    case "minlength":
      return `${capitalize(field)} must be at least ${props.minlength} characters`;
    case "maxlength":
      return `${capitalize(field)} cannot exceed ${props.maxlength} characters`;
    case "enum":
      return `Invalid ${field}`;
    case "regexp":
      return `Invalid ${field} format`;
    default:
      // CastError (wrong type, e.g. an object or a bad date) and others
      return `Invalid value for ${field}`;
  }
};

module.exports = { getValidationMessage };
