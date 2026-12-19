package com.masterservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "questionnaire")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Questionnaire {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Questionnaire name is required")
    @Size(max = 200, message = "Questionnaire name must not exceed 200 characters")
    @Column(nullable = false, length = 200)
    private String questionnaireName;

    @NotBlank(message = "Questionnaire code is required")
    @Size(max = 100, message = "Questionnaire code must not exceed 100 characters")
    @Column(nullable = false, unique = true, length = 100)
    private String questionnaireCode;

    @Column(columnDefinition = "TEXT")
    private String description;

    @NotEmpty(message = "At least one supported language is required")
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "JSON")
    @Builder.Default
    private List<String> languages = new ArrayList<>();

    @NotBlank(message = "Status is required")
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "ACTIVE";

    private LocalDate startDate;

    private LocalDate endDate;

    @NotBlank(message = "Response mode is required")
    @Column(nullable = false, length = 30)
    @Builder.Default
    private String responseMode = "ALL_QUESTIONS";

    @NotNull(message = "allowSingleSubmission is required")
    @Column(nullable = false)
    @Builder.Default
    private Boolean allowSingleSubmission = true;

    @OneToMany(mappedBy = "questionnaire", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC")
    @JsonIgnore
    @Builder.Default
    private List<QuestionSection> sections = new ArrayList<>();

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
