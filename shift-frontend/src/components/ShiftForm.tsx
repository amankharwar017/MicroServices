import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { Box, Card, CardContent, IconButton, Paper, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import AttachFileOutlinedIcon from "@mui/icons-material/AttachFileOutlined";
import CloseIcon from "@mui/icons-material/Close";
import TextField from "./TextField";
import TextArea from "./TextArea";
import MultiselectAutoComplete from "./MultiselectAutoComplete";
import Attachment from "./Attachment";
import type { ShiftFormData } from "../types/shift";

export interface ShiftDropdownOption {
  label: string;
  value: string;
}

export interface ShiftOptionsData {
  shiftTypeOptions: ShiftDropdownOption[];
  dayOptions: ShiftDropdownOption[];
  overtimeOptions: ShiftDropdownOption[];
  nightShiftOptions: ShiftDropdownOption[];
  weeklyOffOptions: ShiftDropdownOption[];
  statusOptions: ShiftDropdownOption[];
}

interface ShiftFormLayoutProps {
  title: string;
  icon: ReactNode;
  closeAriaLabel: string;
  onBack: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  actions: ReactNode;
  actionsSx?: SxProps<Theme>;
  children: ReactNode;
}

export function ShiftFormLayout({
  title,
  icon,
  closeAriaLabel,
  onBack,
  onSubmit,
  actions,
  actionsSx,
  children,
}: ShiftFormLayoutProps) {
  return (
    <Paper elevation={0} className="shift-form-card">
      <form onSubmit={onSubmit} noValidate>
        <Box className="shift-form-header" sx={{ backgroundColor: "#000000", color: "#ffffff", padding: "16px 20px" }}>
          <Box className="shift-form-heading-icon">{icon}</Box>
          <Box className="shift-form-heading-text" sx={{ color: "#ffffff" }}>
            <Typography variant="h6">{title}</Typography>
          </Box>
          <IconButton type="button" onClick={onBack} aria-label={closeAriaLabel} sx={{ color: "#ffffff", ml: "auto" }}>
            <CloseIcon />
          </IconButton>
        </Box>
        {children}
        <Box
          className="shift-form-actions"
          sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 1, ...actionsSx }}
        >
          {actions}
        </Box>
      </form>
    </Paper>
  );
}

interface ShiftFormFieldsProps {
  data: ShiftFormData;
  errOf: (name: keyof ShiftFormData) => string | undefined;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onNumberChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onUpdateField: (name: keyof ShiftFormData, value: unknown) => void;
  onFileChange: (file: File | null) => void;
  selectedFile: File | null;
  attachmentKey?: string | number;
  optionsData: ShiftOptionsData;
}

export default function ShiftFormFields({
  data,
  errOf,
  onChange,
  onNumberChange,
  onUpdateField,
  onFileChange,
  selectedFile,
  attachmentKey,
  optionsData,
}: ShiftFormFieldsProps) {
  const text = (label: string, name: keyof ShiftFormData, type = "text", required = false) => (
    <TextField
      label={label}
      name={name}
      value={String(data[name] ?? "")}
      onChange={onChange}
      type={type}
      required={required}
      error={Boolean(errOf(name))}
      helperText={errOf(name)}
    />
  );

  return (
    <>
      <Card elevation={0} className="shift-search-card" sx={{ backgroundColor: "#ffffff !important" }}>
        <CardContent className="shift-search-card-content" sx={{ backgroundColor: "#ffffff !important" }}>
          <Box className="shift-form-fields">
            {text("Shift Code", "shiftCode", "text", true)}
            {text("Shift Name", "shiftName", "text", true)}
            {text("Display Name", "displayName")}
            <MultiselectAutoComplete
              label="Shift Type"
              name="shiftType"
              value={data.shiftType}
              options={optionsData.shiftTypeOptions}
              multiple={false}
              onChange={(value) => onUpdateField("shiftType", Array.isArray(value) ? value[0] ?? "" : value)}
              required
              error={Boolean(errOf("shiftType"))}
              helperText={errOf("shiftType")}
            />
            {text("Start Time", "startTime", "time", true)}
            {text("End Time", "endTime", "time", true)}
            {text("Break Start", "breakStart", "time")}
            {text("Break End", "breakEnd", "time")}
            <TextField
              label="Grace In"
              name="graceIn"
              value={data.graceIn === null ? "" : String(data.graceIn)}
              onChange={onNumberChange}
              type="number"
              error={Boolean(errOf("graceIn"))}
              helperText={errOf("graceIn")}
            />
            <TextField
              label="Grace Out"
              name="graceOut"
              value={data.graceOut === null ? "" : String(data.graceOut)}
              onChange={onNumberChange}
              type="number"
              error={Boolean(errOf("graceOut"))}
              helperText={errOf("graceOut")}
            />
            {text("Shift Color", "shiftColor")}
            <MultiselectAutoComplete
              label="Applicable Days"
              name="applicableDays"
              value={data.applicableDays}
              options={optionsData.dayOptions}
              multiple={true}
              onChange={(value) => {
                const selectedDays = Array.isArray(value) ? value : value ? [value] : [];
                const allDays = optionsData.dayOptions.filter((day) => day.value !== "ALL").map((day) => day.value);
                onUpdateField(
                  "applicableDays",
                  selectedDays.includes("ALL") ? (data.applicableDays.length === allDays.length ? [] : allDays) : selectedDays
                );
              }}
              error={Boolean(errOf("applicableDays"))}
              helperText={errOf("applicableDays")}
            />
          </Box>
        </CardContent>
      </Card>
      <Box className="shift-form-checkboxes">
        <Box className="shift-form-option" sx={{ width: 120 }}>
          <MultiselectAutoComplete
            label="Overtime Allowed"
            name="overtimeAllowed"
            value={data.overtimeAllowed ? "true" : "false"}
            options={optionsData.overtimeOptions}
            multiple={false}
            disableClearable
            size="small"
            onChange={(value) => onUpdateField("overtimeAllowed", (Array.isArray(value) ? value[0] : value) === "true")}
          />
        </Box>
        <Box className="shift-form-option" sx={{ width: 120 }}>
          <MultiselectAutoComplete
            label="Night Shift"
            name="nightShift"
            value={data.nightShift ? "true" : "false"}
            options={optionsData.nightShiftOptions}
            multiple={false}
            disableClearable
            size="small"
            onChange={(value) => onUpdateField("nightShift", (Array.isArray(value) ? value[0] : value) === "true")}
          />
        </Box>
        <Box className="shift-form-option" sx={{ width: 120 }}>
          <MultiselectAutoComplete
            label="Weekly Off"
            name="weeklyOff"
            value={data.weeklyOff ? "true" : "false"}
            options={optionsData.weeklyOffOptions}
            multiple={false}
            disableClearable
            size="small"
            onChange={(value) => onUpdateField("weeklyOff", (Array.isArray(value) ? value[0] : value) === "true")}
          />
        </Box>
      </Box>
      <Box className="shift-form-textareas">
        <TextArea
          label="Description"
          name="description"
          value={data.description}
          onChange={onChange}
          error={Boolean(errOf("description"))}
          helperText={errOf("description")}
          minRows={4}
        />
        <TextArea
          label="Remarks"
          name="remarks"
          value={data.remarks}
          onChange={onChange}
          error={Boolean(errOf("remarks"))}
          helperText={errOf("remarks")}
          minRows={4}
        />
      </Box>
      <Box className="shift-form-attachment">
        <Box className="shift-form-attachment-row">
          <Box className="shift-form-field-icon shift-icon-blue">
            <AttachFileOutlinedIcon />
          </Box>
          <Box className="shift-form-attachment-content">
            <Attachment key={attachmentKey} label="Choose Attachment" accept=".pdf,.doc,.docx" onChange={onFileChange} />
            {selectedFile && (<Typography variant="body2" className="shift-form-selected-file">Selected file: {selectedFile.name}</Typography>)}
            {errOf("attachment") && (<Typography variant="caption" className="shift-form-attachment-error">{errOf("attachment")}</Typography>)}
          </Box>
        </Box>
      </Box>
      <Box className="shift-form-status">
        <Box className="shift-form-status-control">
          <MultiselectAutoComplete
            label="Shift Status"
            name="status"
            value={data.status ? "true" : "false"}
            options={optionsData.statusOptions}
            multiple={false}
            onChange={(value) => onUpdateField("status", (Array.isArray(value) ? value[0] : value) === "true")}
            disableClearable
          />
        </Box>
      </Box>
    </>
  );
}
