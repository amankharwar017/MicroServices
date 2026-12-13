package com.shiftmaster.service;

import com.shiftmaster.dto.ApiResponseDto;
import com.shiftmaster.dto.ShiftAnalyticsDto;
import com.shiftmaster.dto.ShiftRequestDto;
import com.shiftmaster.dto.ShiftResponseDto;
import com.shiftmaster.dto.ShiftSearchRequestDto;
import com.shiftmaster.entity.Shift;
import com.shiftmaster.exception.InvalidShiftRequestException;
import com.shiftmaster.exception.ShiftAlreadyDeletedException;
import com.shiftmaster.exception.ShiftNotFoundException;
import com.shiftmaster.mapper.ShiftMapper;
import com.shiftmaster.repository.ShiftAnalyticsRepository;
import com.shiftmaster.repository.ShiftRepository;
import com.shiftmaster.util.ShiftUtil;
import com.shiftmaster.validator.ShiftValidator;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ShiftService {
    private final ShiftRepository shiftRepository;
    private final ShiftMapper shiftMapper;
    private final ShiftValidator shiftValidator;
    private final ShiftUtil shiftUtil;
    private final ShiftHistoryService shiftHistoryService;
    private final ObjectMapper objectMapper;
    private final Validator beanValidator;
    private final ShiftEmailService shiftEmailService;
    private final ShiftNotificationService shiftNotificationService;
    private final ShiftAnalyticsRepository shiftAnalyticsRepository;

    @Transactional
    @CacheEvict(value = {"shiftList", "shiftById"}, allEntries = true)
    public ResponseEntity<ApiResponseDto> saveMultipleShifts(List<ShiftRequestDto> requests) {
        if (requests == null || requests.isEmpty())
            throw new InvalidShiftRequestException("Atleast one shift is required");
        List<String> operations = new ArrayList<>();
        List<ShiftResponseDto> savedShifts = requests.stream().map(request -> {
            boolean isNew = request.getId() == null;
            Shift shift = isNew ? new Shift() : shiftRepository.findById(request.getId()).orElseThrow(() -> new ShiftNotFoundException("shift not found with id :" + request.getId()));
            ShiftResponseDto odlValues = isNew ? null : shiftMapper.toResponse(shift);
            String operation = isNew ? "CREATE" : !odlValues.isStatus() && Boolean.TRUE.equals(request.getStatus()) ? "REACTIVATED" : "UPDATE";
            operations.add(operation);
            if (isNew) {
                shiftValidator.validateShiftForSave(request);
            } else {
                shiftValidator.validateShiftForUpdate(request.getId(), request);
            }
            BeanUtils.copyProperties(request, shift);
            if (Boolean.TRUE.equals(request.getStatus()))
                shift.setDeleted(false);
            shiftUtil.setApplicableDays(request, shift);
            shift.setWorkingHours(shiftUtil.calculateWorkingHours(request.getStartTime(), request.getEndTime()));
            Shift savedShift = shiftRepository.save(shift);
            ShiftResponseDto response = shiftMapper.toResponse(savedShift);
            shiftHistoryService.recordHistory(savedShift.getId(), savedShift.getShiftCode(), operation, odlValues, response);
            sendEmailAfterCommit(response, operation);
            String notificationTitle = "CREATE".equals(operation) ? "Shift Created" : "REACTIVATED".equals(operation) ? "Shift Reactivated" : "Shift Updated";
            String notificationMessage = "Shift " + savedShift.getShiftCode() + " (" + savedShift.getShiftName() + ") was " + ("CREATE".equals(operation) ? "created" : "REACTIVATED".equals(operation) ? "reactivated" : "updated") + " successfully.";
            shiftNotificationService.createNotification(notificationTitle, notificationMessage, operation, savedShift.getId());
            return response;
        }).toList();
        boolean hasUpdate = requests.stream().anyMatch(request -> request.getId() != null);
        if (requests.size() == 1 && hasUpdate) {
            String operation = operations.getFirst();
            return ResponseEntity.ok(new ApiResponseDto(HttpStatus.OK.value(), "REACTIVATED".equals(operation) ? "Shift reactivated successfully" : "Shift updated successfully"));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(new ApiResponseDto(HttpStatus.CREATED.value(), savedShifts.size() + " shifts saved successfully"));

    }

    @Transactional
    @CacheEvict(value = "shiftList", allEntries = true)
    public ResponseEntity<ApiResponseDto> deleteShift(Long id) {
        Shift shift = shiftRepository.findById(id).orElseThrow(() -> new ShiftNotFoundException("Shift not found with id: " + id));
        if (shift.isDeleted()) throw new ShiftAlreadyDeletedException("Shift is already deleted");
        ShiftResponseDto oldValues = shiftMapper.toResponse(shift);
        shift.setStatus(false);
        Shift deletedShift = shiftRepository.save(shift);
        shiftHistoryService.recordHistory(deletedShift.getId(), deletedShift.getShiftCode(), "DELETE", oldValues, shiftMapper.toResponse(deletedShift));
        sendEmailAfterCommit(shiftMapper.toResponse(deletedShift), "DELETE");
        shiftNotificationService.createNotification("Shift Deleted", "Shift " + deletedShift.getShiftCode() + " (" + deletedShift.getShiftName() + ") was deactivated successfully.", "DELETE", deletedShift.getId());
        return ResponseEntity.ok(new ApiResponseDto(HttpStatus.OK.value(), "Shift deactivated and deleted successfully with id: " + id));
    }

    private void sendEmailAfterCommit(ShiftResponseDto shift, String operation) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                shiftEmailService.sendShiftNotification(shift, operation);
            }
        });
    }


    @Cacheable(value = "shiftById", key = "#id")
    public ShiftResponseDto getShiftById(Long id) {
        Shift shift = shiftRepository.findById(id).orElseThrow(() -> new ShiftNotFoundException("Shift not found with id: " + id));
        return shiftMapper.toResponse(shift);
    }

    @Cacheable(value = "shiftList", key = "#request.toString() + '-' + #pageable.pageNumber + '-' + #pageable.pageSize + '-' + #pageable.sort.toString()")
    public Page<ShiftResponseDto> searchShifts(ShiftSearchRequestDto request, Pageable pageable) {
        Page<Shift> shifts = shiftRepository.findAll(shiftUtil.createShiftSearchSpecification(request), pageable);
        return shifts.map(shiftMapper::toResponse);
    }


    public List<Map<String, Object>> getCreationTrends(String level, ShiftSearchRequestDto filters) {

        ShiftSearchRequestDto safeFilters = filters != null ? filters : new ShiftSearchRequestDto();
        LocalDateTime createdDateFrom = safeFilters.getCreatedDateFrom() != null ? safeFilters.getCreatedDateFrom().atStartOfDay() : null;
        LocalDateTime createdDateTo = safeFilters.getCreatedDateTo() != null ? safeFilters.getCreatedDateTo().plusDays(1).atStartOfDay() : null;
        List<String> shiftTypes = safeFilters.getShiftType() == null || safeFilters.getShiftType().isEmpty() ? null : safeFilters.getShiftType().stream().map(String::toUpperCase).toList();

        String normalizedLevel = level == null ? "" : level.trim().toUpperCase(Locale.ROOT);
        List<ShiftAnalyticsRepository.TrendCount> trends;
        switch (normalizedLevel) {
            case "YEARLY" ->
                    trends = shiftAnalyticsRepository.getYearlyCreationTrends(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift());
            case "MONTHLY" ->
                    trends = shiftAnalyticsRepository.getMonthlyCreationTrends(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift());
            case "WEEKLY" ->
                    trends = shiftAnalyticsRepository.getWeeklyCreationTrends(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift());
            case "DAILY" ->
                    trends = shiftAnalyticsRepository.getDailyCreationTrends(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift());
            default -> throw new IllegalArgumentException("Invalid trend level. Use YEARLY, MONTHLY, WEEKLY or DAILY");
        }

        return trends.stream().map(row -> {
            Map<String, Object> data = new java.util.HashMap<>();
            data.put("period", row.getPeriod());
            data.put("count", row.getCount());
            return data;
        }).toList();
    }


    public ShiftAnalyticsDto getShiftAnalytics(ShiftSearchRequestDto filters) {

        ShiftSearchRequestDto safeFilters = filters != null ? filters : new ShiftSearchRequestDto();
        LocalDateTime createdDateFrom = safeFilters.getCreatedDateFrom() != null ? safeFilters.getCreatedDateFrom().atStartOfDay() : null;
        LocalDateTime createdDateTo = safeFilters.getCreatedDateTo() != null ? safeFilters.getCreatedDateTo().plusDays(1).atStartOfDay() : null;
        List<String> shiftTypes = safeFilters.getShiftType() == null || safeFilters.getShiftType().isEmpty()
                ? null : safeFilters.getShiftType().stream().map(String::toUpperCase).toList();

        long total = shiftAnalyticsRepository.getTotal(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift());
        Map<String, Long> shiftsByType = new LinkedHashMap<>();
        for (ShiftAnalyticsRepository.ShiftTypeCount row : shiftAnalyticsRepository.getCountByType(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift())) {
            shiftsByType.put(row.getShiftType(), row.getCount());
        }

        Map<String, Long> activeByType = new LinkedHashMap<>();
        for (ShiftAnalyticsRepository.ShiftTypeCount row : shiftAnalyticsRepository.getCountByTypeAndStatus(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift(), true)) {
            activeByType.put(row.getShiftType(), row.getCount());
        }

        Map<String, Long> inactiveByType = new LinkedHashMap<>();
        for (ShiftAnalyticsRepository.ShiftTypeCount row : shiftAnalyticsRepository.getCountByTypeAndStatus(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift(), false)) {
            inactiveByType.put(row.getShiftType(), row.getCount());
        }

        long active = activeByType.values().stream().mapToLong(Long::longValue).sum();
        long inactive = inactiveByType.values().stream().mapToLong(Long::longValue).sum();
        long nightShift = shiftAnalyticsRepository.getNightShiftCount(createdDateFrom, createdDateTo, shiftTypes, safeFilters.getStatus(), safeFilters.getNightShift());

        return new ShiftAnalyticsDto(total, active, inactive, nightShift, shiftsByType, activeByType, inactiveByType);
    }


    public List<String> validateSingleShift(Map<String, Object> row) {
        Set<String> errors = new LinkedHashSet<>();
        if (row == null) {
            errors.add("Record: Record is required");
            return new ArrayList<>(errors);
        }
        String shiftCode = row.get("shiftCode") == null ? "" : String.valueOf(row.get("shiftCode")).trim();
        String shiftName = row.get("shiftName") == null ? "" : String.valueOf(row.get("shiftName")).trim();
        if (!shiftCode.isEmpty() || !shiftName.isEmpty()) {
            List<Shift> existingShifts = shiftRepository.findByShiftCodeOrShiftName(shiftCode.isEmpty() ? null : shiftCode, shiftName.isEmpty() ? null : shiftName);
            for (Shift existing : existingShifts) {
                if (!shiftCode.isEmpty() && existing.getShiftCode() != null && existing.getShiftCode().equalsIgnoreCase(shiftCode)) {
                    errors.add("shiftCode: Shift with code already exists in database");
                }
                if (!shiftName.isEmpty() && existing.getShiftName() != null && existing.getShiftName().equalsIgnoreCase(shiftName)) {
                    errors.add("shiftName: Shift with name already exists in database");
                }
            }
        }
        try {
            ShiftRequestDto request = objectMapper.convertValue(row, ShiftRequestDto.class);
            Set<ConstraintViolation<ShiftRequestDto>> violations = beanValidator.validate(request);
            for (ConstraintViolation<ShiftRequestDto> violation : violations) {
                errors.add(violation.getPropertyPath() + ": " + violation.getMessage());
            }
            if (request.getStartTime() != null && request.getEndTime() != null) {
                try {
                    shiftValidator.validateStartAndBreakTime(request);
                } catch (IllegalArgumentException exception) {
                    String message = exception.getMessage();
                    if ("Start time and end time cannot be same".equals(message)) {
                        errors.add("startTime: " + message);
                        errors.add("endTime: " + message);
                    } else {
                        errors.add("breakStart: " + message);
                        errors.add("breakEnd: " + message);
                    }
                }
            }
        } catch (RuntimeException exception) {
            errors.add("Backend validation: Invalid field format or value");
        }
        return new ArrayList<>(errors);
    }

    public List<Map<String, Object>> validateMultipleShifts(List<Map<String, Object>> requests, int firstDataRow) {
        if (requests == null || requests.isEmpty()) return List.of();
        return java.util.stream.IntStream.range(0, requests.size()).mapToObj(index -> {
            Map<String, Object> request = requests.get(index);
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("rowNumber", index + Math.max(firstDataRow, 1));
            result.put("errors", validateSingleShift(request));
            return result;
        }).toList();
    }


}

