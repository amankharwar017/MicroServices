import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { Button } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import ShiftFormFields, { ShiftFormLayout } from "../../components/ShiftForm";
import type { ShiftOptionsData } from "../../components/ShiftForm";
import { updateShift } from "../shift-api";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "../../redux/store";
import { fetchShiftById, selectShiftById } from "../../redux/cacheSlice";
import { shiftValidationSchema } from "../shift-validation";
import type { ShiftFormValues } from "../shift-validation";
import type { ShiftFormData } from "../../types/shift";
import { initialFormData } from "../shift-utils";

interface UpdateShiftFormProps {
  editShiftId: number;
  onSuccess: (message: string, changes?: { statusChanged: boolean; nightShiftChanged: boolean; restored: boolean }, updatedData?: Record<string, unknown>) => void;
  onError: (message: string) => void;
  onBack: () => void;
  optionsData: ShiftOptionsData;
}



function UpdateShiftForm({ editShiftId, onSuccess, onError, onBack , optionsData}: UpdateShiftFormProps) {
  const dispatch = useDispatch<AppDispatch>();
  
  const shiftFromCache = useSelector((state: RootState) => selectShiftById(state, editShiftId));
  const [formData, setFormData] = useState<ShiftFormData>(initialFormData);
  const [originalFormData, setOriginalFormData] = useState<ShiftFormData | null>(null);
  const [originalIsDeleted, setOriginalIsDeleted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
 
  const { handleSubmit: handleFormSubmit, reset, setValue, formState: { errors: formErrors }, } = useForm<ShiftFormValues>({ resolver: yupResolver(shiftValidationSchema), defaultValues: initialFormData, });

  

  const syncField = (name: keyof ShiftFormValues, value: unknown) => {
    setValue(name, value as never, { shouldDirty: true, shouldValidate: true });
  };

  const updateField = (name: keyof ShiftFormData, value: unknown) => {
    setFormData((previous) => ({ ...previous, [name]: value }));
    syncField(name as keyof ShiftFormValues, value);
    setErrors((previous) => ({ ...previous, [name]: "" }));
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
    updateField("attachment", file?.name ?? originalFormData?.attachment ?? "");
  };

  const hasFormChanged = () => {
    if (originalFormData === null) return true;
    const normalizeData = (data: ShiftFormData) => ({ ...data, applicableDays: [...data.applicableDays].sort(), });
    return JSON.stringify(normalizeData(formData)) !== JSON.stringify(normalizeData(originalFormData)) || selectedFile !== null;
  };

  const submitValidForm = async () => {
    setErrors({});
    if (!hasFormChanged()) {
      onSuccess("No changes detected.");
      return;
    }
    try {
      const payload = {
        shiftCode: formData.shiftCode,
        shiftName: formData.shiftName,
        displayName: formData.displayName || null,
        shiftType: formData.shiftType,
        startTime: formData.startTime,
        endTime: formData.endTime,
        breakStart: formData.breakStart || null,
        breakEnd: formData.breakEnd || null,
        graceIn: formData.graceIn,
        graceOut: formData.graceOut,
        overtimeAllowed: formData.overtimeAllowed,
        nightShift: formData.nightShift,
        weeklyOff: formData.weeklyOff,
        shiftColor: formData.shiftColor || null,
        applicableDays: formData.applicableDays.map((day) => day.toUpperCase()),
        description: formData.description || null,
        attachment: formData.attachment || null,
        remarks: formData.remarks || null,
        status: formData.status,
      };
      const changes = {
        statusChanged: originalFormData !== null && originalFormData.status !== formData.status,
        nightShiftChanged: originalFormData !== null && originalFormData.nightShift !== formData.nightShift,
        restored: originalIsDeleted && formData.status,
      };
      const response = await updateShift(editShiftId, payload);
      onSuccess(response.data?.message ?? "Shift updated successfully.", changes, payload);
      setFormData(initialFormData);
      reset(initialFormData);
      setOriginalFormData(null);
      setOriginalIsDeleted(false);
      setSelectedFile(null);
      setErrors({});
    } catch (error: unknown) {
      console.error("Update error:", error);
      const axiosError = error as {
        response?: { data?: { message?: string; error?: Record<string, string>; } };
      };
      const backendErrors = axiosError.response?.data?.error;
      if (backendErrors) setErrors(backendErrors);
      onError(axiosError.response?.data?.message ?? "Failed to update shift.");
    }
  };

  const handleInvalidForm = (validationErrors: typeof formErrors) => {
    const mappedErrors: Record<string, string> = {};
    Object.entries(validationErrors).forEach(([field, error]) => {
      if (error?.message) {
        mappedErrors[field] = String(error.message);
      }
    });
    setErrors(mappedErrors);
  };

  useEffect(() => {
    const fetchShiftForEdit = async () => {
      setErrors({});
      setSelectedFile(null);
      try {
        if (shiftFromCache) {
          const shift = shiftFromCache;
          setOriginalIsDeleted(Boolean(shift.isDeleted));
          const shiftData: ShiftFormData = {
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
          };
          setFormData(shiftData);
          reset(shiftData);
          setOriginalFormData(shiftData);
          setSelectedFile(null);
          setErrors({});
        } else {
          await dispatch(fetchShiftById(editShiftId));
        }
      } catch (error) {
        console.error("Failed to fetch data for edit:", error);
        onError("Failed to load shift details.");
      }
    };
    fetchShiftForEdit();
  }, [editShiftId, shiftFromCache, dispatch, reset]);

  return (
    <ShiftFormLayout
      title="Update Shift"
      icon={<EditOutlinedIcon />}
      closeAriaLabel="Close Update Shift Form"
      onBack={onBack}
      onSubmit={handleFormSubmit(submitValidForm, handleInvalidForm)}
      actions={
        <>
          <Button type="submit" variant="contained" className="shift-form-submit-button" sx={{ backgroundColor: "#15803d", color: "#ffffff", "&:hover": { backgroundColor: "#166534" } }}>Update Shift</Button>
          <Button type="button" variant="contained" onClick={onBack} className="shift-form-back-button" sx={{ backgroundColor: "#dc2626", color: "#ffffff", "&:hover": { backgroundColor: "#b91c1c" } }}>Back</Button>
        </>
      }
    >
      <ShiftFormFields
        data={formData}
        errOf={(name) => errors[name]}
        onChange={handleChange}
        onNumberChange={handleNumberChange}
        onUpdateField={updateField}
        onFileChange={handleFileChange}
        selectedFile={selectedFile}
        optionsData={optionsData}
      />
    </ShiftFormLayout>
  );
}

export default UpdateShiftForm;