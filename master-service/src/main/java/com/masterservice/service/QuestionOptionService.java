package com.masterservice.service;

import com.masterservice.dto.QuestionOptionRequestDto;
import com.masterservice.dto.QuestionOptionResponseDto;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionOption;
import com.masterservice.exception.QuestionNotFoundException;
import com.masterservice.exception.QuestionOptionNotFoundException;
import com.masterservice.repository.QuestionOptionRepository;
import com.masterservice.repository.QuestionRepository;
import com.masterservice.validator.QuestionValidator;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class QuestionOptionService {

    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final QuestionValidator questionValidator;

    public QuestionOptionResponseDto createQuestionOption(QuestionOptionRequestDto request) {
        Question question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        questionValidator.validateOptionSupport(question.getQuestionType());
        QuestionOption option = new QuestionOption();
        BeanUtils.copyProperties(request, option);
        option.setQuestion(question);
        QuestionOption saved = questionOptionRepository.save(option);
        QuestionOptionResponseDto response = new QuestionOptionResponseDto();
        BeanUtils.copyProperties(saved, response);
        response.setQuestionId(question.getId());

        return response;
    }

    public List<QuestionOptionResponseDto> getQuestionOptions(Long questionId) {
        if (!questionRepository.existsById(questionId)) {
            throw new QuestionNotFoundException("Question not found");
        }
        return questionOptionRepository.findByQuestion_IdOrderByDisplayOrderAsc(questionId).stream().map(option -> {
            QuestionOptionResponseDto response = new QuestionOptionResponseDto();
            BeanUtils.copyProperties(option, response);
            response.setQuestionId(questionId);
            return response;
        }).toList();
    }

    public QuestionOptionResponseDto updateQuestionOption(Long id, QuestionOptionRequestDto request) {
        QuestionOption option = questionOptionRepository.findById(id)
                .orElseThrow(() -> new QuestionOptionNotFoundException("Question option not found"));
        Question question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new QuestionNotFoundException("Question not found"));
        questionValidator.validateOptionSupport(question.getQuestionType());
        BeanUtils.copyProperties(request, option);
        option.setQuestion(question);
        QuestionOption updated = questionOptionRepository.save(option);
        QuestionOptionResponseDto response = new QuestionOptionResponseDto();
        BeanUtils.copyProperties(updated, response);
        response.setQuestionId(question.getId());

        return response;
    }

    public void deleteQuestionOption(Long id) {
        QuestionOption option = questionOptionRepository.findById(id)
                .orElseThrow(() -> new QuestionOptionNotFoundException("Question option not found"));
        questionOptionRepository.delete(option);
    }
}
