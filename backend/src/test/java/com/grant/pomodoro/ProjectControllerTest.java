package com.grant.pomodoro;

import com.grant.pomodoro.controller.ProjectController;
import com.grant.pomodoro.model.Project;
import com.grant.pomodoro.repository.ProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProjectControllerTest {
    @Mock
    private ProjectRepository repository;

    private ProjectController controller;

    @BeforeEach
    void setUp() {
        controller = new ProjectController();
        ReflectionTestUtils.setField(controller, "projectRepository", repository);
    }

    @Test
    void createsAndListsProjectsForTheRequestingDevice() {
        Project project = new Project();
        when(repository.save(project)).thenReturn(project);
        when(repository.findByDeviceId("phone")).thenReturn(List.of(project));

        controller.createProject("phone", project);

        assertEquals("phone", project.getDeviceId());
        assertEquals(List.of(project), controller.getAllProjects("phone"));
        assertEquals(List.of(), controller.getAllProjects("laptop"));
    }

    @Test
    void rejectsAccessToAnotherDevicesProject() {
        when(repository.findByIdAndDeviceId(1L, "laptop")).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> controller.getProjectById(1L, "laptop"));
        assertThrows(ResponseStatusException.class, () -> controller.updateProject(1L, "laptop", new Project()));
        assertThrows(ResponseStatusException.class, () -> controller.completePomodoro(1L, "laptop"));
        assertThrows(ResponseStatusException.class, () -> controller.deleteProject(1L, "laptop"));
        verify(repository, never()).delete(any(Project.class));
        verify(repository, never()).save(any(Project.class));
    }

    @Test
    void deleteAllOnlyDeletesProjectsForTheRequestingDevice() {
        Project project = new Project();
        when(repository.findByDeviceId("phone")).thenReturn(List.of(project));

        controller.deleteAllProjects("phone");

        verify(repository).deleteAll(List.of(project));
        verify(repository, never()).deleteAll();
    }
}