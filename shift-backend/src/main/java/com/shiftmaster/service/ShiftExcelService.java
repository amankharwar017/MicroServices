package com.shiftmaster.service;

import com.commonservice.dto.ExcelValidationResponseDto;
import com.commonservice.service.ExcelService;
import com.commonservice.service.ExcelValidationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ShiftExcelService {

    private static final List<String> SHIFT_HEADERS = List.of(
            "Shift Code*", "Shift Name*", "Display Name", "Shift Type*", "Start Time*", "End Time*",
            "Break Start", "Break End", "Grace In", "Grace Out", "Overtime Allowed", "Night Shift",
            "Weekly Off", "Shift Color", "Applicable Days", "Description", "Attachment", "Remarks", "Status"
    );

    private static final List<String> SHIFT_SAMPLE = List.of(
            "M0001", "Morning Shift", "Morning", "General", "09:00", "18:00",
            "13:00", "14:00", "10", "10", "Yes", "No", "No", "#4CAF50",
            "MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY", "Sample shift", "", "Sample data", "Active"
    );

    private final ExcelService excelService;
    private final ExcelValidationService excelValidationService;

    public byte[] generateTemplate() throws IOException {
        return excelService.generateTemplate("Shift Template", SHIFT_HEADERS, SHIFT_SAMPLE);
    }

    public ExcelValidationResponseDto validateFile(
            MultipartFile file, boolean requireDataRows, List<String> requiredHeaders) throws IOException {
        try (InputStream inputStream = file.getInputStream()) {
            return excelValidationService.validateFile(
                    file.getOriginalFilename(), file.getSize(), inputStream, requireDataRows, requiredHeaders);
        }
    }
}
