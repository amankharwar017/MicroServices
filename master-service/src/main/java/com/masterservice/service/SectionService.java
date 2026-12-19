package com.masterservice.service;

import com.masterservice.dto.QuestionOrderRequestDto;
import com.masterservice.dto.SectionRequestDto;
import com.masterservice.dto.SectionResponseDto;
import com.masterservice.entity.QuestionSection;
import com.masterservice.entity.Questionnaire;
import com.masterservice.exception.InvalidQuestionnaireException;
import com.masterservice.exception.ResourceNotFoundException;
import com.masterservice.repository.QuestionSectionRepository;
import com.masterservice.util.FeedbackUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SectionService {

    private final QuestionSectionRepository sectionRepository;
    private final QuestionnaireService questionnaireService;
    private final QuestionService questionService;

    @Transactional
    public ResponseEntity<SectionResponseDto> createSection(SectionRequestDto dto) {
        Questionnaire questionnaire = questionnaireService.findById(dto.getQuestionnaireId());
        String status = dto.getStatus() != null ? dto.getStatus().toUpperCase() : FeedbackUtil.statusActive();
        if (!FeedbackUtil.isValidStatus(status)) {
            throw new InvalidQuestionnaireException("Invalid section status: " + status);
        }

        QuestionSection section = new QuestionSection();
        BeanUtils.copyProperties(dto, section);
        section.setQuestionnaire(questionnaire);
        section.setDisplayOrder(dto.getDisplayOrder() != null ? dto.getDisplayOrder() : 0);
        section.setStatus(status);

        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(sectionRepository.save(section), false));
    }

    @Transactional(readOnly = true)
    public ResponseEntity<List<SectionResponseDto>> getSectionsByQuestionnaireResponse(Long questionnaireId) {
        return ResponseEntity.ok(getSectionsByQuestionnaire(questionnaireId));
    }

    @Transactional(readOnly = true)
    public List<SectionResponseDto> getSectionsByQuestionnaire(Long questionnaireId) {
        questionnaireService.findById(questionnaireId);
        return sectionRepository.findByQuestionnaireIdOrderByDisplayOrderAsc(questionnaireId).stream()
                .map(s -> toDto(s, true))
                .toList();
    }

    @Transactional
    public ResponseEntity<SectionResponseDto> updateSection(Long id, SectionRequestDto dto) {
        QuestionSection existing = findById(id);
        existing.setSectionName(dto.getSectionName());
        existing.setDescription(dto.getDescription());
        if (dto.getDisplayOrder() != null) {
            existing.setDisplayOrder(dto.getDisplayOrder());
        }
        if (dto.getStatus() != null) {
            String status = dto.getStatus().toUpperCase();
            if (!FeedbackUtil.isValidStatus(status)) {
                throw new InvalidQuestionnaireException("Invalid section status: " + status);
            }
            existing.setStatus(status);
        }
        return ResponseEntity.ok(toDto(sectionRepository.save(existing), false));
    }

    @Transactional
    public ResponseEntity<Void> deleteSection(Long id) {
        QuestionSection existing = findById(id);
        sectionRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }

    @Transactional
    public ResponseEntity<List<SectionResponseDto>> reorderSections(Long questionnaireId, List<QuestionOrderRequestDto> orders) {
        questionnaireService.findById(questionnaireId);
        for (QuestionOrderRequestDto order : orders) {
            QuestionSection section = findById(order.getId());
            if (!section.getQuestionnaire().getId().equals(questionnaireId)) {
                throw new InvalidQuestionnaireException("Section " + order.getId() + " does not belong to questionnaire " + questionnaireId);
            }
            section.setDisplayOrder(order.getDisplayOrder());
            sectionRepository.save(section);
        }
        return ResponseEntity.ok(getSectionsByQuestionnaire(questionnaireId));
    }

    public QuestionSection findById(Long id) {
        return sectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Section not found with id: " + id));
    }

    public SectionResponseDto toDto(QuestionSection section, boolean includeQuestions) {
        SectionResponseDto dto = SectionResponseDto.builder().build();
        BeanUtils.copyProperties(section, dto);
        dto.setQuestionnaireId(section.getQuestionnaire().getId());
        dto.setQuestions(includeQuestions ? questionService.getQuestionsBySection(section.getId()) : null);
        return dto;
    }
}
