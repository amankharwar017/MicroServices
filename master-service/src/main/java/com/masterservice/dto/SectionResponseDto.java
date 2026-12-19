package com.masterservice.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class SectionResponseDto {
    private Long id;
    private Long questionnaireId;
    private String sectionName;
    private String description;
    private Integer displayOrder;
    private String status;
    private List<QuestionResponseDto> questions;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
