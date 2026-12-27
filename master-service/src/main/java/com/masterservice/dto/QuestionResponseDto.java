package com.masterservice.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@Builder
public class QuestionResponseDto {
    private Long id;
    private String answerType;
    private Map<String, List<QuestionResponseDto>> feedbackSubQuestion;
    private boolean mandatory;
    private String moduleName;
    private List<Map<String, Object>> option;
    private String question;
    private String questionName;
    private Map<String, Object> showHide;
    private List<String> ticketFor;
    private String description;
    private String placeholder;
    private String defaultValue;
    private Integer minSelection;
    private Integer maxSelection;
    private Map<String, Object> validationRules;
    private Integer displayOrder;
    private Long parentQuestionId;
    private Long sectionId;
    private String sectionName;
    private Long questionnaireId;
    private Map<String, Object> translations;
    private boolean status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
