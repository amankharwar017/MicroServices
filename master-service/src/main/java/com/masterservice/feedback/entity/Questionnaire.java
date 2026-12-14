package com.masterservice.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

//
@Entity
@Table(name = "questionnaire")
@Getter
@Setter
public class Questionnaire {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "questionnaire_code", nullable = false, unique = true, length = 50)
    private String questionnaireCode;

    @Column(name = "questionnaire_name", nullable = false, length = 150)
    private String questionnaireName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "response_mode", nullable = false)
    private String responseMode = "STEP_BY_STEP";

    @Column(nullable = false, length = 20)
    private String status = "DRAFT";

    private LocalDate startDate;

    private LocalDate endDate;

    @Column(name = "allow_single_submission")
    private boolean allowSingleSubmission = true;

    private LocalDateTime createdAt;

    private Long createdBy;

    private LocalDateTime updatedAt;

    private Long updatedBy;
}
