package com.shiftmaster.repository;


import com.shiftmaster.dto.ShiftDashboardCountDto;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class ShiftCountRepository {

    @PersistenceContext
    private EntityManager entityManager;

    public ShiftDashboardCountDto getCounts() {
        long total = count(false, null);
        long active = count(false, true);
        long inactive = count(false, false);
        long nightShift = count(true, null);

        List<ShiftDashboardCountDto.ShiftTypeCountDto> shiftsByType =
                entityManager.createQuery("""
                        SELECT s.shiftType , COUNT(s),
                             SUM(CASE WHEN s.status = true THEN 1 ELSE 0 END),
                             SUM(CASE WHEN s.status = false THEN 1 ELSE 0 END)
                        FROM Shift s
                        WHERE s.isDeleted = false
                        GROUP BY s.shiftType
                        ORDER BY s.shiftType
                        """, Object[].class).getResultList().stream().map(row -> new ShiftDashboardCountDto.ShiftTypeCountDto(
                        row[0] == null ? "Unspecified" : row[0].toString(),
                        ((Number) row[1]).longValue(),
                        ((Number) row[2]).longValue(),
                        ((Number) row[3]).longValue())).toList();
        long dayShift = Math.max(0, total - nightShift);
        List<ShiftDashboardCountDto.NightDistributionDto> nightDistribution = List.of(
                new ShiftDashboardCountDto.NightDistributionDto("Night Shift", nightShift),
                new ShiftDashboardCountDto.NightDistributionDto("Day Shift", dayShift));

        return new ShiftDashboardCountDto(total, active, inactive, nightShift, shiftsByType, nightDistribution);
    }


    public long count(boolean night, Boolean status) {
        StringBuilder jpql = new StringBuilder("""
                SELECT COUNT(s) FROM Shift s WHERE s.isDeleted = false""");
        if (night) jpql.append(" AND s.nightShift = true");
        if (status != null) jpql.append(status ? " AND s.status = true" : " AND s.status = false");
        return entityManager.createQuery(jpql.toString(), Long.class).getSingleResult();
    }
}