package com.shiftmaster.repository;

import com.shiftmaster.entity.Shift;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ShiftAnalyticsRepository extends JpaRepository<Shift, Long> {

    interface ShiftTypeCount {
        String getShiftType();
        Long getCount();
    }

    interface TrendCount {
        String getPeriod();
        Long getCount();
    }
    @Query("""
        SELECT COUNT(s)
        FROM Shift s
        WHERE (:createdDateFrom IS NULL OR s.createdAt >= :createdDateFrom)
          AND (:createdDateTo IS NULL OR s.createdAt < :createdDateTo)
          AND (:shiftTypes IS NULL OR UPPER(s.shiftType) IN :shiftTypes)
          AND (:filterStatus IS NULL OR s.status = :filterStatus)
          AND (:filterNightShift IS NULL OR s.nightShift = :filterNightShift)
        """)
    long getTotal(@Param("createdDateFrom") LocalDateTime createdDateFrom, @Param("createdDateTo") LocalDateTime createdDateTo,
                  @Param("shiftTypes") List<String> shiftTypes, @Param("filterStatus") Boolean filterStatus, @Param("filterNightShift") Boolean filterNightShift);


    @Query("""
            SELECT s.shiftType AS shiftType, COUNT(s) AS countō
            FROM Shift s
            WHERE (:createdDateFrom IS NULL OR s.createdAt >= :createdDateFrom)
              AND (:createdDateTo IS NULL OR s.createdAt < :createdDateTo)
              AND (:shiftTypes IS NULL OR UPPER(s.shiftType) IN :shiftTypes)
              AND (:filterStatus IS NULL OR s.status = :filterStatus)
              AND (:filterNightShift IS NULL OR s.nightShift = :filterNightShift)
            GROUP BY s.shiftType
            """)
    List<ShiftTypeCount> getCountByType(@Param("createdDateFrom") LocalDateTime createdDateFrom, @Param("createdDateTo") LocalDateTime createdDateTo,
                                        @Param("shiftTypes") List<String> shiftTypes, @Param("filterStatus") Boolean filterStatus, @Param("filterNightShift") Boolean filterNightShift);


    @Query("""
        SELECT s.shiftType AS shiftType, COUNT(s) AS count
        FROM Shift s
        WHERE (:createdDateFrom IS NULL OR s.createdAt >= :createdDateFrom)
          AND (:createdDateTo IS NULL OR s.createdAt < :createdDateTo)
          AND (:shiftTypes IS NULL OR UPPER(s.shiftType) IN :shiftTypes)
          AND (:filterStatus IS NULL OR s.status = :filterStatus)
          AND (:filterNightShift IS NULL OR s.nightShift = :filterNightShift)
          AND s.status = :status
        GROUP BY s.shiftType
        """)
    List<ShiftTypeCount> getCountByTypeAndStatus(@Param("createdDateFrom") LocalDateTime createdDateFrom, @Param("createdDateTo") LocalDateTime createdDateTo, @Param("shiftTypes") List<String> shiftTypes,
                                                 @Param("filterStatus") Boolean filterStatus, @Param("filterNightShift") Boolean filterNightShift, @Param("status") Boolean status);


    @Query("""
        SELECT COUNT(s)
        FROM Shift s
        WHERE (:createdDateFrom IS NULL OR s.createdAt >= :createdDateFrom)
          AND (:createdDateTo IS NULL OR s.createdAt < :createdDateTo)
          AND (:shiftTypes IS NULL OR UPPER(s.shiftType) IN :shiftTypes)
          AND (:filterStatus IS NULL OR s.status = :filterStatus)
          AND (:filterNightShift IS NULL OR s.nightShift = :filterNightShift)
          AND s.nightShift = true
        """)
    long getNightShiftCount(@Param("createdDateFrom") LocalDateTime createdDateFrom, @Param("createdDateTo") LocalDateTime createdDateTo,
                            @Param("shiftTypes") List<String> shiftTypes, @Param("filterStatus") Boolean filterStatus, @Param("filterNightShift") Boolean filterNightShift);


    @Query("""
        SELECT
            FUNCTION('DATE_FORMAT', s.createdAt, '%Y') AS period,
            COUNT(s) AS count
        FROM Shift s
        WHERE s.createdAt IS NOT NULL
          AND (:createdDateFrom IS NULL OR s.createdAt >= :createdDateFrom)
          AND (:createdDateTo IS NULL OR s.createdAt < :createdDateTo)
          AND (:shiftTypes IS NULL OR UPPER(s.shiftType) IN :shiftTypes)
          AND (:filterStatus IS NULL OR s.status = :filterStatus)
          AND (:filterNightShift IS NULL OR s.nightShift = :filterNightShift)
        GROUP BY FUNCTION('DATE_FORMAT', s.createdAt, '%Y')
        ORDER BY FUNCTION('DATE_FORMAT', s.createdAt, '%Y')
        """)
    List<TrendCount> getYearlyCreationTrends(@Param("createdDateFrom") LocalDateTime createdDateFrom, @Param("createdDateTo") LocalDateTime createdDateTo,
                                             @Param("shiftTypes") List<String> shiftTypes, @Param("filterStatus") Boolean filterStatus, @Param("filterNightShift") Boolean filterNightShift);


    @Query("""
        SELECT
            FUNCTION('DATE_FORMAT', s.createdAt, '%Y-%m') AS period,
            COUNT(s) AS count
        FROM Shift s
        WHERE s.createdAt IS NOT NULL
          AND (:createdDateFrom IS NULL OR s.createdAt >= :createdDateFrom)
          AND (:createdDateTo IS NULL OR s.createdAt < :createdDateTo)
          AND (:shiftTypes IS NULL OR UPPER(s.shiftType) IN :shiftTypes)
          AND (:filterStatus IS NULL OR s.status = :filterStatus)
          AND (:filterNightShift IS NULL OR s.nightShift = :filterNightShift)
        GROUP BY FUNCTION('DATE_FORMAT', s.createdAt, '%Y-%m')
        ORDER BY FUNCTION('DATE_FORMAT', s.createdAt, '%Y-%m')
        """)
    List<TrendCount> getMonthlyCreationTrends(@Param("createdDateFrom") LocalDateTime createdDateFrom, @Param("createdDateTo") LocalDateTime createdDateTo,
                                              @Param("shiftTypes") List<String> shiftTypes, @Param("filterStatus") Boolean filterStatus, @Param("filterNightShift") Boolean filterNightShift);


    @Query("""
        SELECT
            CONCAT(
                CONCAT(FUNCTION('DATE_FORMAT', s.createdAt, '%x'), '-W'),
                FUNCTION('DATE_FORMAT', s.createdAt, '%v')
            ) AS period,
            COUNT(s) AS count
        FROM Shift s
        WHERE s.createdAt IS NOT NULL
          AND (:createdDateFrom IS NULL OR s.createdAt >= :createdDateFrom)
          AND (:createdDateTo IS NULL OR s.createdAt < :createdDateTo)
          AND (:shiftTypes IS NULL OR UPPER(s.shiftType) IN :shiftTypes)
          AND (:filterStatus IS NULL OR s.status = :filterStatus)
          AND (:filterNightShift IS NULL OR s.nightShift = :filterNightShift)
        GROUP BY
            CONCAT(
                CONCAT(FUNCTION('DATE_FORMAT', s.createdAt, '%x'), '-W'),
                FUNCTION('DATE_FORMAT', s.createdAt, '%v')
            )
        ORDER BY
            CONCAT(
                CONCAT(FUNCTION('DATE_FORMAT', s.createdAt, '%x'), '-W'),
                FUNCTION('DATE_FORMAT', s.createdAt, '%v')
            )
        """)
    List<TrendCount> getWeeklyCreationTrends(@Param("createdDateFrom") LocalDateTime createdDateFrom, @Param("createdDateTo") LocalDateTime createdDateTo,
                                             @Param("shiftTypes") List<String> shiftTypes, @Param("filterStatus") Boolean filterStatus, @Param("filterNightShift") Boolean filterNightShift);


    @Query("""
        SELECT
            FUNCTION('DATE_FORMAT', s.createdAt, '%Y-%m-%d') AS period,
            COUNT(s) AS count
        FROM Shift s
        WHERE s.createdAt IS NOT NULL
          AND (:createdDateFrom IS NULL OR s.createdAt >= :createdDateFrom)
          AND (:createdDateTo IS NULL OR s.createdAt < :createdDateTo)
          AND (:shiftTypes IS NULL OR UPPER(s.shiftType) IN :shiftTypes)
          AND (:filterStatus IS NULL OR s.status = :filterStatus)
          AND (:filterNightShift IS NULL OR s.nightShift = :filterNightShift)
        GROUP BY FUNCTION('DATE_FORMAT', s.createdAt, '%Y-%m-%d')
        ORDER BY FUNCTION('DATE_FORMAT', s.createdAt, '%Y-%m-%d')
        """)
    List<TrendCount> getDailyCreationTrends(@Param("createdDateFrom") LocalDateTime createdDateFrom, @Param("createdDateTo") LocalDateTime createdDateTo,
                                            @Param("shiftTypes") List<String> shiftTypes, @Param("filterStatus") Boolean filterStatus, @Param("filterNightShift") Boolean filterNightShift);
}