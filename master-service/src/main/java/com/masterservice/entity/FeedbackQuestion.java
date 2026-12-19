package com.masterservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "feedback_question")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeedbackQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Answer type is required")
    @Column(nullable = false, length = 50)
    private String answerType;

    @NotNull(message = "Mandatory flag is required")
    @Column(nullable = false)
    @Builder.Default
    private Boolean mandatory = false;

    @Size(max = 100, message = "Module name must not exceed 100 characters")
    @Column(length = 100)
    private String moduleName;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "options_json", columnDefinition = "JSON")
    @Builder.Default
    private List<Map<String, Object>> option = new ArrayList<>();

    @NotBlank(message = "Question text is required")
    @Column(nullable = false, columnDefinition = "TEXT")
    private String question;

    @Size(max = 150, message = "Question name must not exceed 150 characters")
    @Column(length = 150)
    private String questionName;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "JSON")
    @Builder.Default
    private Map<String, Object> showHide = new HashMap<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "JSON")
    @Builder.Default
    private List<Long> ticketFor = new ArrayList<>();

    @Column(columnDefinition = "TEXT")
    private String description;

    @Size(max = 255, message = "Placeholder must not exceed 255 characters")
    @Column(length = 255)
    private String placeholder;

    @Column(columnDefinition = "TEXT")
    private String defaultValue;

    @Min(value = 0, message = "minSelection must be non-negative")
    private Integer minSelection;

    @Min(value = 0, message = "maxSelection must be non-negative")
    private Integer maxSelection;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "JSON")
    @Builder.Default
    private Map<String, Object> validationRules = new HashMap<>();

    @NotNull(message = "Display order is required")
    @Min(value = 0, message = "Display order must be non-negative")
    @Column(nullable = false)
    @Builder.Default
    private Integer displayOrder = 0;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_question_id")
    @JsonIgnore
    private FeedbackQuestion parentQuestion;

    @OneToMany(mappedBy = "parentQuestion", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC")
    @Builder.Default
    private List<FeedbackQuestion> feedbackSubQuestion = new ArrayList<>();

    @NotNull(message = "Section is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "section_id", nullable = false)
    @JsonIgnore
    private QuestionSection section;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "JSON")
    @Builder.Default
    private Map<String, Object> translations = new HashMap<>();

    @NotBlank(message = "Status is required")
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "ACTIVE";

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
