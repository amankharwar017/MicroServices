package com.masterservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Getter
@Setter
public class QuestionRequestDto {
    @NotNull(message = "Section ID is required")
    private Long sectionId;

    private Long parentQuestionId;

    @NotBlank(message = "Answer type is required")
    private String answerType;

    private boolean mandatory = false;
    private String moduleName;
    private List<Map<String, Object>> option = new ArrayList<>();

    @NotBlank(message = "Question text is required")
    private String question;

    private String questionName;
    private Map<String, Object> showHide = new HashMap<>();
    private List<String> ticketFor = new ArrayList<>();
    private String description;
    private String placeholder;
    private String defaultValue;
    private Integer minSelection;
    private Integer maxSelection;
    private Map<String, Object> validationRules = new HashMap<>();
    private Integer displayOrder = 0;
    private Map<String, Object> translations = new HashMap<>();
    private boolean status = true;
}
