package com.masterservice.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "question_condition")
@Getter
@Setter
public class QuestionCondition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Question whose visibility depends on a condition
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    // Question whose answer is checked
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "source_question_id", nullable = false)
    private Question sourceQuestion;

    @Column(name = "condition_operator", nullable = false, length = 30)
    private String conditionOperator;

    @Column(name = "condition_value", nullable = false, columnDefinition = "TEXT")
    private String conditionValue;

    @Column(name = "logical_operator", length = 10)
    private String logicalOperator = "AND";

    @Column(name = "is_active")
    private boolean active = true;
}