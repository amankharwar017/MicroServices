package com.masterservice.feedback.util;

import com.masterservice.feedback.entity.Question;
import com.masterservice.feedback.repository.QuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class FeedbackUtil {

    private final QuestionRepository questionRepository;

    public List<Question> getDescendants(Long questionId) {
        List<Question> descendants = new ArrayList<>();
        List<Question> children = questionRepository.findByParentQuestion_IdOrderByDisplayOrderAsc(questionId);
        for (Question child : children) {
            descendants.add(child);
            descendants.addAll(getDescendants(child.getId()));
        }
        return descendants;
    }

    public int getSubtreeHeight(Long questionId) {
        List<Question> children = questionRepository.findByParentQuestion_IdOrderByDisplayOrderAsc(questionId);
        if (children.isEmpty()) return 0;
        int maxHeight = 0;
        for (Question child : children) {
            maxHeight = Math.max(maxHeight, getSubtreeHeight(child.getId()) + 1);
        }
        return maxHeight;
    }

    public void updateChildLevels(Question parent) {

        List<Question> children = questionRepository.findByParentQuestion_IdOrderByDisplayOrderAsc(parent.getId());
        for (Question child : children) {
            child.setQuestionLevel(parent.getQuestionLevel() + 1);
            questionRepository.save(child);
            updateChildLevels(child);
        }
    }
}