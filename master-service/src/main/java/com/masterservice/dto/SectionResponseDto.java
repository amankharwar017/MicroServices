package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SectionResponseDto {
    private Long id;
    private Long questionnaireId;
    private String sectionName;
    private String description;
    private Integer displayOrder;
    private boolean active;
}
