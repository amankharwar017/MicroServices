package com.masterservice.feedback.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionRequestDto {

    private Long questionnaireId;
    private Long sectionId;
    private Long parentQuestionId;

    private String questionText;
    private String questionType;
    private Integer questionLevel = 1;

    private boolean mandatory = false;

    private String helperText;
    private String placeholder;
    private String defaultValue;

    private Integer displayOrder;
    private Integer minSelection;
    private Integer maxSelection;

    private String validationConfig;
    private boolean active = true;
}
