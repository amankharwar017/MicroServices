
package com.commonservice.service;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

public class ExcelService {

    private static final List<String> SHIFT_HEADERS = List.of(
            "Shift Code*", "Shift Name*", "Display Name", "Shift Type*", "Start Time*", "End Time*",
            "Break Start", "Break End", "Grace In", "Grace Out", "Overtime Allowed", "Night Shift",
            "Weekly Off", "Shift Color", "Applicable Days", "Description", "Attachment", "Remarks", "Status"
    );

    private static final List<String> MANDATORY_FIELDS = List.of(
            "Shift Code", "Shift Name", "Shift Type",
            "Start Time", "End Time"
    );

    private static final String[] SHIFT_DEMO = {
            "M0001", "M-abc1", "Morning", "General", "09:00", "18:00",
            "13:00", "14:00", "10", "10",
            "Yes", "No", "No", "#4CAF50",
            "MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY",
            "Demo shift", "", "Sample data", "Active"
    };

    public byte[] downloadShiftTemplate() throws IOException {

        String sheetName = "Shift Template";

        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet(sheetName);

            Row mandatoryRow = sheet.createRow(0);
            Row headerRow = sheet.createRow(1);
            Row demoRow = sheet.createRow(2);

            for (int i = 0; i < SHIFT_HEADERS.size(); i++) {

                String header = SHIFT_HEADERS.get(i);

                mandatoryRow.createCell(i).setCellValue(
                        MANDATORY_FIELDS.contains(header.replace("*", ""))
                                ? "MANDATORY" : "OPTIONAL"
                );

                headerRow.createCell(i).setCellValue(header);

                Cell demoCell = demoRow.createCell(i);
                Object value = SHIFT_DEMO[i];

                if (value instanceof Boolean) {
                    demoCell.setCellValue((Boolean) value);
                } else if (value instanceof Number) {
                    demoCell.setCellValue(((Number) value).doubleValue());
                } else {
                    demoCell.setCellValue(String.valueOf(value));
                }

                sheet.setColumnWidth(i, 20 * 256);
            }

            sheet.createFreezePane(0, 2);

            workbook.write(output);
            return output.toByteArray();
        }
    }
}
