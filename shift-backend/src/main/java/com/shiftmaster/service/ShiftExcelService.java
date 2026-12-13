
package com.shiftmaster.service;

import com.commonservice.service.ExcelService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ShiftExcelService {

    private final ExcelService excelService;
    private final ShiftService shiftService;

    // Excel Template Download
    public byte[] downloadShiftTemplate() throws IOException {
        return excelService.downloadShiftTemplate();
    }

    // Excel Rows Validation
    public List<Map<String, Object>> validateMultipleShifts(
            List<Map<String, Object>> requests) {

        List<Map<String, Object>> results = new ArrayList<>();

        if (requests == null || requests.isEmpty()) {
            return results;
        }

        for (int index = 0; index < requests.size(); index++) {

            Map<String, Object> row = requests.get(index);

            List<String> errors = row == null
                    ? List.of("Record: Record is required")
                    : shiftService.validateSingleShift(row);

            Map<String, Object> result = new LinkedHashMap<>();

            result.put("rowNumber", index + 2);
            result.put("errors", errors);

            results.add(result);
        }

        return results;
    }
}
