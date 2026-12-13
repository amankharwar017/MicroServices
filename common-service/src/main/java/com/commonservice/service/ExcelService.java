
package com.commonservice.service;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.WorkbookUtil;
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

    private static final String[] SHIFT_DEMO = {
            "M0001", "M-abc1", "Morning", "General", "09:00", "18:00",
            "13:00", "14:00", "10", "10",
            "Yes", "No", "No", "#4CAF50",
            "MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY",
            "Demo shift", "", "Sample data", "Active"
    };

    public byte[] downloadShiftTemplate() throws IOException {

        String sheetName = "Shift Template";
        WorkbookUtil.validateSheetName(sheetName);

        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet(sheetName);

            Row headerRow = sheet.createRow(1);
            Row demoRow = sheet.createRow(2);

            CellStyle style = workbook.createCellStyle();
            Font font = workbook.createFont();
            font.setBold(true);
            style.setFont(font);

            for (int i = 0; i < SHIFT_HEADERS.size(); i++) {

                Cell cell = headerRow.createCell(i);
                cell.setCellValue(SHIFT_HEADERS.get(i));
                cell.setCellStyle(style);

                if (i < SHIFT_DEMO.length && !SHIFT_DEMO[i].isEmpty()) {
                    demoRow.createCell(i).setCellValue(SHIFT_DEMO[i]);
                }

                sheet.setColumnWidth(i, 20 * 256);
            }

            sheet.createFreezePane(0, 2);

            workbook.write(output);

            return output.toByteArray();
        }
    }
}
