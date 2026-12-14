package com.masterservice.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "question")
@Getter
@Setter
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "questionnaire_id", nullable = false)
    private Questionnaire questionnaire;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "section_id")
    private QuestionSection section;

    // Parent question for sub-question hierarchy
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_question_id")
    private Question parentQuestion;

    @Column(name = "question_text", nullable = false, columnDefinition = "TEXT")
    private String questionText;

    // DROPDOWN, RADIO, CHECKBOX, TEXT, TEXTAREA,
    // EMOJI_RATING, STAR_RATING, YES_NO, DATE, TIME, NUMBER
    @Column(name = "question_type", nullable = false, length = 30)
    private String questionType;

    // 1 = Main, 2 = Sub, 3 = Sub-sub
    @Column(name = "question_level", nullable = false)
    private Integer questionLevel = 1;

    @Column(name = "is_mandatory")
    private boolean mandatory = false;

    @Column(name = "helper_text", columnDefinition = "TEXT")
    private String helperText;

    @Column(length = 255)
    private String placeholder;

    @Column(name = "default_value", columnDefinition = "TEXT")
    private String defaultValue;

    @Column(name = "display_order")
    private Integer displayOrder;

    @Column(name = "min_selection")
    private Integer minSelection;

    @Column(name = "max_selection")
    private Integer maxSelection;

    @Column(name = "validation_config", columnDefinition = "JSON")
    private String validationConfig;

    @Column(name = "is_active")
    private boolean active = true;
}