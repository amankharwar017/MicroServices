import { useEffect, useState , type ChangeEvent } from "react";
import { Box, Button, IconButton, Paper, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CloseIcon from "@mui/icons-material/Close";
import { useForm, useWatch } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import ShiftFormFields from "../../components/ShiftForm";
import type { ShiftOptionsData } from "../../components/ShiftForm";
import { updateShift } from "../shift-api";
import { shiftValidationSchema } from "../shift-validation";
import type { ShiftFormData, ShiftResponse } from "../../types/shift";
import { getApiErrorMessage, initialFormData, toShiftPayload } from "../shift-utils";

interface UpdateShiftFormProps {
  shift: ShiftResponse | null;
  onSuccess: (message: string, 
              changes?: { statusChanged: boolean; nightShiftChanged: boolean; restored: boolean }, 
              updatedData?: Record<string, unknown>) => void;
  onError: (message: string) => void;
  onBack: () => void;
  optionsData: ShiftOptionsData;
}

const toFormValues = (shift: ShiftResponse): ShiftFormData => ({
  shiftCode: shift.shiftCode ?? "",
  shiftName: shift.shiftName ?? "",
  displayName: shift.displayName ?? "",
  shiftType: shift.shiftType ?? "General",
  startTime: shift.startTime ?? "",
  endTime: shift.endTime ?? "",
  breakStart: shift.breakStart ?? "",
  breakEnd: shift.breakEnd ?? "",
  graceIn: shift.graceIn ?? null,
  graceOut: shift.graceOut ?? null,
  overtimeAllowed: shift.overtimeAllowed ?? false,
  nightShift: shift.nightShift ?? false,
  weeklyOff: shift.weeklyOff ?? false,
  shiftColor: shift.shiftColor ?? "#000000",
  applicableDays: (shift.applicableDays ?? []).map((day) => day.toUpperCase()),
  description: shift.description ?? "",
  attachment: shift.attachment ?? "",
  remarks: shift.remarks ?? "",
  status: shift.status ?? true,
});

function UpdateShiftForm({ shift, onSuccess, onError, onBack, optionsData }: UpdateShiftFormProps) {

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { control, handleSubmit, reset, setValue, setError, clearErrors, getValues, formState: { errors, isDirty } } = useForm<ShiftFormData>({
      defaultValues: shift ? toFormValues(shift) : initialFormData,
      resolver: yupResolver(shiftValidationSchema) as unknown as Resolver<ShiftFormData>, });

  useEffect(() => {
    setSelectedFile(null);
    reset(shift ? toFormValues(shift) : initialFormData);
  }, [shift, reset]);

  const data = (useWatch({ control }) as ShiftFormData | undefined) ?? getValues();

  const updateField = (name: keyof ShiftFormData, value: unknown) => {
    setValue(name, value as never, { shouldDirty: true, shouldValidate: true });
    clearErrors(name);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    updateField(name as keyof ShiftFormData, value);
  };

  const handleNumberChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    updateField(name as keyof ShiftFormData, value === "" ? null : Number(value));
  };

  const handleFileChange = (file: File | null) => {
    setSelectedFile(file);
    updateField("attachment", file?.name ?? shift?.attachment ?? "");
  };

  const submitValidForm = handleSubmit(async (values) => {
    if (!shift) return;
    if (!isDirty && selectedFile === null) {
      onSuccess("No changes detected.");
      return;
    }
    clearErrors();
    try {
      const payload = toShiftPayload(values as unknown as Record<string, unknown>);
      const changes = {
        statusChanged: shift.status !== values.status,
        nightShiftChanged: shift.nightShift !== values.nightShift,
        restored: Boolean(shift.isDeleted) && values.status,
      };
      const response = await updateShift(shift.id, payload);
      onSuccess(response.data?.message ?? "Shift updated successfully.", changes, payload);
      setSelectedFile(null);
      reset(initialFormData);
    } catch (error: unknown) {
      console.error("Update error:", error);
      const axiosError = error as { response?: { data?: { message?: string; error?: Record<string, string> } } };
      const backendErrors = axiosError.response?.data?.error;
      if (backendErrors) {
        Object.entries(backendErrors).forEach(([field, message]) => {
          setError(field as keyof ShiftFormData, { message });
        });
      }
      onError(getApiErrorMessage(error, "Failed to update shift."));
    }
  });

  if (!shift) return null;

  return (
    <Paper elevation={0} className="shift-form-card">
      <form onSubmit={submitValidForm} noValidate>
        <Box className="shift-form-header">
          <Box className="shift-form-heading-icon">
              <EditOutlinedIcon />
          </Box>
          <Box className="shift-form-heading-text">
            <Typography variant="h6">Update Shift</Typography>
          </Box>
          <IconButton 
              type="button" 
              onClick={onBack} 
              aria-label="Close Update Shift Form" 
              className="shift-form-close-btn">
            <CloseIcon />
          </IconButton>
        </Box>

        <ShiftFormFields
          data={data}
          errOf={(name) => errors[name]?.message}
          onChange={handleChange}
          onNumberChange={handleNumberChange}
          onUpdateField={updateField}
          onFileChange={handleFileChange}
          selectedFile={selectedFile}
          optionsData={optionsData}
        />

        <Box className="shift-form-actions">
          <Button 
            type="submit" 
            variant="contained" 
            className="shift-form-submit-button" 
            sx={{ backgroundColor: "#15803d", color: "#ffffff", "&:hover": { backgroundColor: "#166534" } }}
            >Update Shift
          </Button>
          <Button 
             type="button" 
             variant="contained" 
             onClick={onBack} 
             className="shift-form-back-button" 
             sx={{ backgroundColor: "#dc2626", color: "#ffffff", "&:hover": { backgroundColor: "#b91c1c" } }}
             >Back
          </Button>
        </Box>
      </form>
    </Paper>
  );
}

export default UpdateShiftForm;
