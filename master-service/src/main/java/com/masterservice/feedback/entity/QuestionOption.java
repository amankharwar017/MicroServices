package com.masterservice.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "question_option")
@Getter
@Setter
public class QuestionOption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "option_value", nullable = false, length = 150)
    private String optionValue;

    @Column(name = "option_label", nullable = false, length = 255)
    private String optionLabel;

    @Column(name = "display_order")
    private Integer displayOrder;

    @Column(name = "is_default")
    private boolean defaultOption = false;

    @Column(name = "is_active")
    private boolean active = true;
}