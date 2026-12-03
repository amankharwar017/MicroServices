package com.shiftmaster.repository;

import com.shiftmaster.dto.ShiftAnalyticsDto;
import com.shiftmaster.dto.ShiftSearchRequestDto;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import jakarta.persistence.TypedQuery;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Repository
public class ShiftAnalyticsRepository {

    @PersistenceContext
    private EntityManager entityManager;

    public ShiftAnalyticsDto getShiftAnalytics(ShiftSearchRequestDto filters) {
        ShiftSearchRequestDto safeFilters = filters != null ? filters : new ShiftSearchRequestDto();
        long total = getTotal(safeFilters);
        Map<String, Long> shiftsByType = getCountByType(safeFilters);
        Map<String, Long> activeByType = getCountByTypeAndStatus(safeFilters, true);
        Map<String, Long> inactiveByType = getCountByTypeAndStatus(safeFilters, false);
        long active = activeByType.values().stream().mapToLong(Long::longValue).sum();
        long inactive = inactiveByType.values().stream().mapToLong(Long::longValue).sum();
        long nightShift = getNightShiftCount(safeFilters);

        return new ShiftAnalyticsDto(total, active, inactive, nightShift, shiftsByType, activeByType, inactiveByType);
    }

    public List<Map<String, Object>> getCreationTrends(String level, ShiftSearchRequestDto filters) {
        ShiftSearchRequestDto safeFilters = filters != null ? filters : new ShiftSearchRequestDto();
        String normalizedLevel = level == null ? "" : level.trim().toUpperCase(Locale.ROOT);
        String period = switch (normalizedLevel) {
            case "YEARLY" -> "FUNCTION('DATE_FORMAT', s.createdAt, '%Y')";
            case "MONTHLY" -> "FUNCTION('DATE_FORMAT', s.createdAt, '%Y-%m')";
            case "WEEKLY" ->
                    "CONCAT(CONCAT(FUNCTION('DATE_FORMAT', s.createdAt, '%x'), '-W'), " + "FUNCTION('DATE_FORMAT', s.createdAt, '%v'))";
            case "DAILY" -> "FUNCTION('DATE_FORMAT', s.createdAt, '%Y-%m-%d')";
            default -> throw new IllegalArgumentException("Invalid trend level. Use YEARLY, MONTHLY, WEEKLY or DAILY");
        };
        StringBuilder jpql = new StringBuilder("SELECT " + period + ", COUNT(s) FROM Shift s WHERE s.createdAt IS NOT NULL");
        appendFilters(jpql, safeFilters);
        jpql.append(" GROUP BY ").append(period);
        jpql.append(" ORDER BY ").append(period);
        TypedQuery<Object[]> query = entityManager.createQuery(jpql.toString(), Object[].class);
        setFilterParameters(query, safeFilters);

        return query.getResultList().stream().map(row -> {
            Map<String, Object> data = new HashMap<>();
            data.put("month", row[0]);
            data.put("count", ((Number) row[1]).longValue());
            return data;
        }).toList();

    }

    private long getTotal(ShiftSearchRequestDto filters) {
        StringBuilder jpql = new StringBuilder("SELECT COUNT(s) FROM Shift s WHERE 1 = 1");
        appendFilters(jpql, filters);
        Query query = entityManager.createQuery(jpql.toString());
        setFilterParameters(query, filters);
        return ((Number) query.getSingleResult()).longValue();

    }

    private Map<String, Long> getCountByType(ShiftSearchRequestDto filters) {
        StringBuilder jpql = new StringBuilder("SELECT s.shiftType, COUNT(s) " + "FROM Shift s WHERE 1 = 1");
        appendFilters(jpql, filters);
        jpql.append(" GROUP BY s.shiftType");
        TypedQuery<Object[]> query = entityManager.createQuery(jpql.toString(), Object[].class);
        setFilterParameters(query, filters);
        return toMap(query.getResultList());
    }

    private Map<String, Long> getCountByTypeAndStatus(ShiftSearchRequestDto filters, boolean status) {
        StringBuilder jpql = new StringBuilder("SELECT s.shiftType, COUNT(s) " + "FROM Shift s WHERE 1 = 1");
        appendFilters(jpql, filters);
        jpql.append(" AND s.status = :status");
        jpql.append(" GROUP BY s.shiftType");
        TypedQuery<Object[]> query = entityManager.createQuery(jpql.toString(), Object[].class);
        setFilterParameters(query, filters);
        query.setParameter("status", status);
        return toMap(query.getResultList());
    }


    private long getNightShiftCount(ShiftSearchRequestDto filters) {
        StringBuilder jpql = new StringBuilder("SELECT COUNT(s) FROM Shift s WHERE 1 = 1");
        appendFilters(jpql, filters);
        jpql.append(" AND s.nightShift = true");
        Query query = entityManager.createQuery(jpql.toString());
        setFilterParameters(query, filters);
        return ((Number) query.getSingleResult()).longValue();
    }

    private void appendFilters(StringBuilder jpql, ShiftSearchRequestDto filters) {

        if (filters.getCreatedDateFrom() != null) {
            jpql.append(" AND s.createdAt >= :createdDateFrom");
        }
        if (filters.getCreatedDateTo() != null) {
            jpql.append(" AND s.createdAt < :createdDateTo");
        }
        if (filters.getShiftType() != null && !filters.getShiftType().isEmpty()) {
            jpql.append(" AND UPPER(s.shiftType) IN :shiftTypes");
        }
        if (filters.getStatus() != null) {
            jpql.append(" AND s.status = :filterStatus");
        }
        if (filters.getNightShift() != null) {
            jpql.append(" AND s.nightShift = :filterNightShift");
        }
    }

    private void setFilterParameters(Query query, ShiftSearchRequestDto filters) {
        if (filters.getCreatedDateFrom() != null) {
            query.setParameter("createdDateFrom", filters.getCreatedDateFrom().atStartOfDay());
        }
        if (filters.getCreatedDateTo() != null) {
            query.setParameter("createdDateTo", filters.getCreatedDateTo().plusDays(1).atStartOfDay());
        }
        if (filters.getShiftType() != null && !filters.getShiftType().isEmpty()) {
            query.setParameter("shiftTypes", filters.getShiftType().stream().map(String::toUpperCase).toList());
        }
        if (filters.getStatus() != null) {
            query.setParameter("filterStatus", filters.getStatus());
        }
        if (filters.getNightShift() != null) {
            query.setParameter("filterNightShift", filters.getNightShift());
        }
    }


    private Map<String, Long> toMap(List<Object[]> rows) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (Object[] row : rows) {
            result.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
        }
        return result;
    }
}