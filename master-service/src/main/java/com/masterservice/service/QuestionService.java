package com.masterservice.service;

import com.masterservice.dto.QuestionOrderRequestDto;
import com.masterservice.dto.QuestionRequestDto;
import com.masterservice.dto.QuestionResponseDto;
import com.masterservice.entity.FeedbackQuestion;
import com.masterservice.entity.QuestionSection;
import com.masterservice.exception.ResourceNotFoundException;
import com.masterservice.repository.FeedbackQuestionRepository;
import com.masterservice.repository.QuestionSectionRepository;
import com.masterservice.util.FeedbackUtil;
import com.masterservice.validator.FeedbackValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class QuestionService {

    private final FeedbackQuestionRepository questionRepository;
    private final QuestionSectionRepository sectionRepository;
    private final FeedbackValidator feedbackValidator;

    @Transactional
    public ResponseEntity<QuestionResponseDto> createQuestion(QuestionRequestDto dto) {
        QuestionSection section = sectionRepository.findById(dto.getSectionId())
                .orElseThrow(() -> new ResourceNotFoundException("Section not found with id: " + dto.getSectionId()));

        FeedbackQuestion parent = null;
        if (dto.getParentQuestionId() != null) {
            parent = findById(dto.getParentQuestionId());
        }

        FeedbackQuestion question = new FeedbackQuestion();
        BeanUtils.copyProperties(dto, question);
        question.setSection(section);
        question.setParentQuestion(parent);
        question.setAnswerType(dto.getAnswerType().toUpperCase());
        question.setMandatory(dto.getMandatory() != null ? dto.getMandatory() : false);
        question.setDisplayOrder(dto.getDisplayOrder() != null ? dto.getDisplayOrder() : 0);
        question.setStatus(dto.getStatus() != null ? dto.getStatus().toUpperCase() : FeedbackUtil.statusActive());

        feedbackValidator.validateQuestion(question, parent, section.getQuestionnaire().getLanguages());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(questionRepository.save(question)));
    }

    @Transactional(readOnly = true)
    public ResponseEntity<List<QuestionResponseDto>> getQuestionsBySectionResponse(Long sectionId) {
        return ResponseEntity.ok(getQuestionsBySection(sectionId));
    }

    @Transactional(readOnly = true)
    public List<QuestionResponseDto> getQuestionsBySection(Long sectionId) {
        return questionRepository.findBySectionIdAndParentQuestionIsNullOrderByDisplayOrderAsc(sectionId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ResponseEntity<QuestionResponseDto> getQuestionById(Long id) {
        return ResponseEntity.ok(toDto(findById(id)));
    }

    @Transactional
    public ResponseEntity<QuestionResponseDto> updateQuestion(Long id, QuestionRequestDto dto) {
        FeedbackQuestion existing = findById(id);
        QuestionSection section = sectionRepository.findById(dto.getSectionId())
                .orElseThrow(() -> new ResourceNotFoundException("Section not found with id: " + dto.getSectionId()));

        FeedbackQuestion parent = null;
        if (dto.getParentQuestionId() != null) {
            parent = findById(dto.getParentQuestionId());
        }

        BeanUtils.copyProperties(dto, existing, "id", "createdAt", "updatedAt", "feedbackSubQuestion", "section", "parentQuestion");
        existing.setSection(section);
        existing.setParentQuestion(parent);
        existing.setAnswerType(dto.getAnswerType().toUpperCase());
        existing.setMandatory(dto.getMandatory() != null ? dto.getMandatory() : false);
        if (dto.getStatus() != null) {
            existing.setStatus(dto.getStatus().toUpperCase());
        }

        feedbackValidator.validateQuestion(existing, parent, section.getQuestionnaire().getLanguages());
        return ResponseEntity.ok(toDto(questionRepository.save(existing)));
    }

    @Transactional
    public ResponseEntity<Void> deleteQuestion(Long id) {
        FeedbackQuestion existing = findById(id);
        questionRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }

    @Transactional
    public ResponseEntity<Void> reorderQuestions(List<QuestionOrderRequestDto> orders) {
        for (QuestionOrderRequestDto order : orders) {
            FeedbackQuestion q = findById(order.getId());
            q.setDisplayOrder(order.getDisplayOrder());
            questionRepository.save(q);
        }
        return ResponseEntity.ok().build();
    }

    public FeedbackQuestion findById(Long id) {
        return questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));
    }

    public QuestionResponseDto toDto(FeedbackQuestion q) {
        List<QuestionResponseDto> subQuestions = q.getFeedbackSubQuestion() == null ? List.of()
                : q.getFeedbackSubQuestion().stream().map(this::toDto).toList();

        QuestionResponseDto dto = QuestionResponseDto.builder().build();
        BeanUtils.copyProperties(q, dto, "feedbackSubQuestion", "parentQuestionId", "sectionId");
        dto.setFeedbackSubQuestion(subQuestions);
        dto.setParentQuestionId(q.getParentQuestion() != null ? q.getParentQuestion().getId() : null);
        dto.setSectionId(q.getSection().getId());
        return dto;
    }
}
