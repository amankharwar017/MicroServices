import { useState } from "react";
import type { ChangeEvent } from "react";
import { Box, Button, Typography } from "@mui/material";
import AddBoxOutlinedIcon from "@mui/icons-material/AddBoxOutlined";
import DeleteIcon from "@mui/icons-material/Delete";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import ShiftFormFields, { ShiftFormLayout } from "../../components/ShiftForm";
import type { ShiftOptionsData } from "../../components/ShiftForm";
import { saveMultipleShifts } from "../shift-api";
import { shiftValidationSchema } from "../shift-validation";
import type { ShiftFormData } from "../../types/shift";
import { initialFormData } from "../shift-utils";

interface AddShiftFormProps {
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onBack: () => void;
  optionsData: ShiftOptionsData;
}

function AddShiftForm({ onSuccess, onError, onBack, optionsData, }: AddShiftFormProps) {
  const [shifts, setShifts] = useState<ShiftFormData[]>([{ ...initialFormData }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedFiles, setSelectedFiles] = useState<(File | null)[]>([null]);
  const [attachmentKey, setAttachmentKey] = useState(0);

  const updateField = (index: number, name: keyof ShiftFormData, value: unknown) => {
    setShifts((previous) => previous.map((shift, i) => i === index ? { ...shift, [name]: value } : shift));
    setErrors((previous) => ({ ...previous, [`${index}-${name}`]: "" }));
  };

  const handleChange = (index: number, event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    updateField(index, name as keyof ShiftFormData, value);
    if (name === "startTime" || name === "endTime") {
      const currentShift = {...shifts[index],[name]: value,};
      if (currentShift.startTime && currentShift.endTime) {
        setErrors((previous) => ({
          ...previous,
          [`${index}-endTime`]: currentShift.endTime <= currentShift.startTime ? "End time should be greater than start time" : "",
        }));
      } else {
        setErrors((previous) => ({...previous,[`${index}-endTime`]: "",}));
      }
    }
  };

  const handleNumberChange = (index: number, event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    updateField(index, name as keyof ShiftFormData, value === "" ? null : Number(value));
  };

  const handleFileChange = (index: number, file: File | null) => {
    setSelectedFiles((previous) => previous.map((item, i) => i === index ? file : item));
    updateField(index, "attachment", file?.name ?? "");
  };

  const handleAddNewShift = () => {
    setShifts((previous) => [...previous, { ...initialFormData, applicableDays: [] }]);
    setSelectedFiles((previous) => [...previous, null]);
  };

  const handleRemoveShift = (index: number) => {
    setShifts((previous) => previous.filter((_, i) => i !== index));
    setSelectedFiles((previous) => previous.filter((_, i) => i !== index));
    setErrors({});
  };

  const handleReset = () => {
    setShifts([{ ...initialFormData, applicableDays: [] }]);
    setSelectedFiles([null]);
    setAttachmentKey((previous) => previous + 1);
    setErrors({});
  };

  const submitValidForm = async () => {
    setErrors({});
    const payload: unknown[] = [];
    const validationErrors: Record<string, string> = {};

    for (let index = 0; index < shifts.length; index++) {
      try {
        const validatedShift = await shiftValidationSchema.validate(shifts[index], { abortEarly: false });
        payload.push({
          ...validatedShift,
          displayName: validatedShift.displayName || null,
          breakStart: validatedShift.breakStart || null,
          breakEnd: validatedShift.breakEnd || null,
          shiftColor: validatedShift.shiftColor || null,
          applicableDays: validatedShift.applicableDays?.map((day) => day?.toUpperCase() ?? "") ?? [],
          description: validatedShift.description || null,
          attachment: validatedShift.attachment || null,
          remarks: validatedShift.remarks || null,
        });
      } catch (error: unknown) {
        if (error instanceof Error && "inner" in error) {
          const validationError = error as { inner?: Array<{ path?: string; message: string }> };
          validationError.inner?.forEach((item) => {
            if (item.path && !validationErrors[`${index}-${item.path}`]) {
              validationErrors[`${index}-${item.path}`] = item.message;
            }
          });
        } else {
          onError("Failed to validate shift details.");
          return;
        }
      }
    }
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    try {
      const response = await saveMultipleShifts(payload);
      onSuccess(response.data?.message ?? "Shifts saved successfully.");
      handleReset();
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { message?: string; error?: Record<string, string> } }; };
      const backendErrors = axiosError.response?.data?.error;
      if (backendErrors) {
        const mappedErrors: Record<string, string> = {};
        Object.entries(backendErrors).forEach(([field, message]) => { mappedErrors[`0-${field}`] = message; });
        setErrors(mappedErrors);
      }
      onError(axiosError.response?.data?.message ?? "Failed to save shifts.");
    }
  };

  return (
    <ShiftFormLayout
      title="Add Shift"
      icon={<AddBoxOutlinedIcon />}
      closeAriaLabel="Close Add Shift Form"
      onBack={onBack}
      onSubmit={(event) => { event.preventDefault(); void submitValidForm(); }}
      actionsSx={{ flexWrap: "nowrap", width: "100%", boxSizing: "border-box", "& .MuiButton-root": { flexShrink: 0, whiteSpace: "nowrap", minWidth: "auto", height: 40, px: 2 } }}
      actions={
        <>
          <Button
            type="submit"
            variant="contained"
            className="shift-form-submit-button"
            sx={{ backgroundColor: "#15803d", color: "#ffffff", "&:hover": { backgroundColor: "#166534" } }}
          >Save Shift{shifts.length > 1 ? "s" : ""}
          </Button>
          <Button
            type="button"
            variant="contained"
            onClick={handleReset}
            sx={{ backgroundColor: "#eab308", color: "#111827", "&:hover": { backgroundColor: "#ca8a04" } }}
          >Reset
          </Button>
          <Button
            type="button"
            variant="contained"
            onClick={onBack}
            className="shift-form-back-button"
            sx={{ backgroundColor: "#dc2626", color: "#ffffff", "&:hover": { backgroundColor: "#b91c1c" } }}
          >Back
          </Button>
          <Button
            type="button"
            variant="contained"
            onClick={handleAddNewShift}
            startIcon={<AddBoxOutlinedIcon />}
            sx={{ backgroundColor: "#1976d2", color: "#ffffff", "&:hover": { backgroundColor: "#1565c0" } }}
          >Add More Shift
          </Button>
        </>
      }
    >
      {shifts.map((shift, index) => (
        <Box key={index} sx={{ mb: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 2, py: 1 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Shift {index + 1}</Typography>
            {shifts.length > 1 && (<Tooltip title="Delete Shift"><IconButton type="button" color="error" size="small" onClick={() => handleRemoveShift(index)} aria-label={`Delete Shift ${index + 1}`}><DeleteIcon /></IconButton></Tooltip>)}
          </Box>
          <ShiftFormFields
            data={shift}
            errOf={(name) => errors[`${index}-${name}`]}
            onChange={(event) => handleChange(index, event)}
            onNumberChange={(event) => handleNumberChange(index, event)}
            onUpdateField={(name, value) => updateField(index, name, value)}
            onFileChange={(file) => handleFileChange(index, file)}
            selectedFile={selectedFiles[index]}
            attachmentKey={`${index}-${attachmentKey}`}
            optionsData={optionsData}
          />
        </Box>
      ))}
    </ShiftFormLayout>
  );
}

export default AddShiftForm;
