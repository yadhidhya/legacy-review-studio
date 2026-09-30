import { BenchmarkCase } from '../types';

export const BENCHMARK_CASES: BenchmarkCase[] = [
  {
    id: 'defects4j-math70',
    title: 'Bisection Numerical Solver (Defects4J Math-70)',
    filename: 'BisectionSolver.java',
    language: 'java',
    benchmarkSource: 'Defects4J Benchmark Suite (Apache Commons Math v2.0)',
    description: 'Empirical benchmark bug where solve(UnivariateRealFunction, double, double, double) invokes the wrong overloaded method, discarding the initial guess parameter and triggering integer overflow & precision failure on infinite loops.',
    sourceCode: `package org.apache.commons.math.analysis.solvers;

import org.apache.commons.math.FunctionEvaluationException;
import org.apache.commons.math.MaxIterationsExceededException;
import org.apache.commons.math.analysis.UnivariateRealFunction;

public class BisectionSolver extends UnivariateRealSolverImpl {

    @Deprecated
    public BisectionSolver(UnivariateRealFunction f) {
        super(f, 100, 1e-6);
    }

    public BisectionSolver() {
        super(100, 1e-6);
    }

    /**
     * Solves a univariate real function using the bisection algorithm.
     */
    public double solve(final UnivariateRealFunction f, double min, double max, double initial)
        throws MaxIterationsExceededException, FunctionEvaluationException {
        // Bug: calls solve(min, max) instead of solve(f, min, max) with initial guess
        return solve(min, max);
    }

    public double solve(final UnivariateRealFunction f, double min, double max)
        throws MaxIterationsExceededException, FunctionEvaluationException {
        
        clearResult();
        verifyInterval(min, max);
        double m;
        double fb;
        double fmin;

        int i = 0;
        while (i < maximalIterationCount) {
            // Defect: (min + max) / 2.0 prone to catastrophic cancellation or overflow with large doubles
            m = UnivariateRealSolverUtils.midpoint(min, max);
            fmin = f.value(min);
            fb = f.value(m);

            if (fmin * fb <= 0.0) {
                // Root is in [min, m]
                max = m;
            } else {
                // Root is in [m, max]
                min = m;
            }

            if (Math.abs(max - min) <= absoluteAccuracy) {
                m = UnivariateRealSolverUtils.midpoint(min, max);
                setResult(m, i);
                return m;
            }
            i++;
        }

        throw new MaxIterationsExceededException(maximalIterationCount);
    }
}`,
    sonarqube: {
      qualityGateStatus: 'FAILED',
      reliabilityRating: 'D',
      securityRating: 'A',
      maintainabilityRating: 'C',
      securityReviewRating: 'A',
      bugsCount: 2,
      vulnerabilitiesCount: 0,
      codeSmellsCount: 4,
      securityHotspotsCount: 0,
      technicalDebt: '1h 15min',
      debtRatio: '7.8%',
      duplicatedLinesDensity: '0.0%',
      coverage: '38.2%',
      cyclomaticComplexity: 9,
      cognitiveComplexity: 11,
      issues: [
        {
          id: 'sq-101',
          ruleId: 'java:S1172',
          title: 'Unused method parameter "initial"',
          description: 'Parameter "initial" is defined in solve(...) but never evaluated in the method body or delegated.',
          severity: 'CRITICAL',
          type: 'BUG',
          line: 23,
          endLine: 26,
          effort: '20min',
          cwe: 'CWE-398',
          remediationNote: 'Delegate execution to solve(f, min, max) or appropriately incorporate the initial bracket guess.'
        },
        {
          id: 'sq-102',
          ruleId: 'java:S2184',
          title: 'Direct floating point arithmetic without bounds checking',
          description: 'Multiplication fmin * fb can underflow to 0.0 or overflow to infinity when evaluating extreme intervals.',
          severity: 'MAJOR',
          type: 'BUG',
          line: 41,
          effort: '30min',
          cwe: 'CWE-682',
          remediationNote: 'Use signum comparison (Double.compare(Math.signum(fmin), Math.signum(fb))) to prevent overflow.'
        },
        {
          id: 'sq-103',
          ruleId: 'java:S1133',
          title: 'Deprecated code should be removed or documented',
          description: 'Constructor BisectionSolver(UnivariateRealFunction f) is marked @Deprecated without explanation in Javadoc.',
          severity: 'MINOR',
          type: 'CODE_SMELL',
          line: 10,
          effort: '10min',
          remediationNote: 'Add @deprecated tag with replacement pointer in the Javadoc comment block.'
        },
        {
          id: 'sq-104',
          ruleId: 'java:S1104',
          title: 'Class fields should have private visibility',
          description: 'UnivariateRealSolverImpl relies on protected mutable state instead of encapsulated getters.',
          severity: 'MINOR',
          type: 'CODE_SMELL',
          line: 8,
          effort: '15min',
          remediationNote: 'Encapsulate internal iteration state.'
        }
      ]
    },
    llmReview: {
      executiveSummary: 'Critical semantic failure identified: The overloaded solve(f, min, max, initial) method delegates to solve(min, max), completely dropping the required UnivariateRealFunction f instance and discarding the user-supplied initial pivot. This causes NullPointerException at runtime or defaults to null function evaluation in stateful callers.',
      hallucinationGroundingScore: 97.4,
      reviewerModel: 'CodeLlama-70B-Instruct (Academic SE Profile v3)',
      latencySeconds: 1.84,
      findings: [
        {
          id: 'llm-01',
          category: 'LOGICAL_BUG',
          title: 'Parameter Dropping & Function Discard in Method Overload',
          severity: 'HIGH',
          lines: [23, 26],
          rootCause: 'In BisectionSolver.java line 25, solve(f, min, max, initial) delegates to solve(min, max). It fails to pass parameter f and ignores initial bracket guess.',
          impactAnalysis: 'Any caller expecting solve(f, min, max, initial) to evaluate function f fails because the zero-argument solve(min, max) executes against the uninitialized base function pointer.',
          recommendation: 'Fix delegation to invoke solve(f, min, max) and validate interval bracket containing initial.',
          confidence: 0.99,
          patch: {
            originalSnippet: `    public double solve(final UnivariateRealFunction f, double min, double max, double initial)
        throws MaxIterationsExceededException, FunctionEvaluationException {
        // Bug: calls solve(min, max) instead of solve(f, min, max) with initial guess
        return solve(min, max);
    }`,
            proposedSnippet: `    public double solve(final UnivariateRealFunction f, double min, double max, double initial)
        throws MaxIterationsExceededException, FunctionEvaluationException {
        return solve(f, min, max);
    }`,
            diffSummary: 'Pass target UnivariateRealFunction f through to the primary solve implementation.'
          }
        },
        {
          id: 'llm-02',
          category: 'EDGE_CASE',
          title: 'Floating Point Sign Multiplicative Underflow',
          severity: 'MEDIUM',
          lines: [41, 42],
          rootCause: 'Condition fmin * fb <= 0.0 will underflow to 0.0 when both fmin and fb are subnormal values of identical sign, causing an erroneous bracket reduction.',
          impactAnalysis: 'Algorithms can converge on non-root intervals or enter infinite loop when dealing with asymptotic zero functions.',
          recommendation: 'Evaluate sign comparison with Math.copySign() or Math.signum() rather than direct floating point multiplication.',
          confidence: 0.94,
          patch: {
            originalSnippet: `            if (fmin * fb <= 0.0) {
                // Root is in [min, m]`,
            proposedSnippet: `            if (Math.signum(fmin) * Math.signum(fb) <= 0.0) {
                // Root is in [min, m]`,
            diffSummary: 'Prevent numerical underflow using signum normalization.'
          }
        }
      ]
    },
    defectPrediction: {
      defectProbability: 0.864,
      classification: 'DEFECT_PRONE',
      decisionThreshold: 0.50,
      confidenceInterval: [0.812, 0.916],
      modelName: 'DeepJIT + Gradient Boosted Trees (PROMISE Jureczko Baseline)',
      trainedDataset: 'PROMISE Software Defect Repository (Apache Commons Subcorpus, N=14,280 commits)',
      metrics: {
        aucRoc: 0.892,
        precision: 0.841,
        recall: 0.887,
        f1Score: 0.863,
        mcc: 0.729,
        brierScore: 0.118
      },
      metricsComparison: [
        {
          metric: 'McCabe Cyclomatic Complexity (v(G))',
          sampleValue: 9,
          cleanBaseline: 3.4,
          defectiveBaseline: 8.7,
          unit: 'edges - nodes + 2',
          status: 'ELEVATED',
          description: 'Control flow branches within bisection numerical loop'
        },
        {
          metric: 'Halstead Program Volume (V)',
          sampleValue: 482.6,
          cleanBaseline: 184.2,
          defectiveBaseline: 460.1,
          unit: 'bits',
          status: 'ALARM',
          description: 'Operator and operand vocabulary length across method'
        },
        {
          metric: 'Coupling Between Objects (CBO)',
          sampleValue: 6,
          cleanBaseline: 2.1,
          defectiveBaseline: 5.8,
          unit: 'classes',
          status: 'ELEVATED',
          description: 'Inter-class dependencies including exception hierarchy'
        },
        {
          metric: 'Line Churn Entropy (H)',
          sampleValue: 0.82,
          cleanBaseline: 0.28,
          defectiveBaseline: 0.74,
          unit: 'Shannon bits',
          status: 'ALARM',
          description: 'Diffusion of recent code modifications across commit boundaries'
        }
      ]
    },
    xai: {
      explainerMethod: 'TreeSHAP',
      baseExpectedValue: 0.284,
      modelOutputScore: 0.864,
      features: [
        {
          featureName: 'halstead_effort',
          label: 'Halstead Effort (E)',
          value: '4,343 operations',
          shapValue: 0.242,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Mental effort required to recreate algorithm exceeds 90th percentile of clean methods.'
        },
        {
          featureName: 'unused_parameter_flag',
          label: 'Static Analyzer Bug Signal',
          value: '1 critical bug',
          shapValue: 0.188,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Presence of dead parameter correlates with 4.2x defect rate in JIT historical telemetry.'
        },
        {
          featureName: 'cyclomatic_complexity',
          label: 'McCabe Complexity v(G)',
          value: '9 branches',
          shapValue: 0.146,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Complexity is above the standard Clean threshold (<= 5).'
        },
        {
          featureName: 'line_churn_entropy',
          label: 'Diffusion Entropy',
          value: '0.82 bits',
          shapValue: 0.089,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'High modification dispersal across historical maintenance commits.'
        },
        {
          featureName: 'unit_test_coverage',
          label: 'Branch Test Coverage',
          value: '38.2%',
          shapValue: 0.075,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Low branch coverage leaves bisection termination invariants unvalidated.'
        },
        {
          featureName: 'lines_of_code',
          label: 'Source Lines (SLOC)',
          value: '58 lines',
          shapValue: -0.160,
          direction: 'DECREASES_DEFECT_RISK',
          empiricalContext: 'Compact method footprint partially dampens overall risk accumulation.'
        }
      ],
      lineSaliency: {
        23: 0.65,
        24: 0.72,
        25: 0.95,
        26: 0.60,
        39: 0.40,
        40: 0.45,
        41: 0.85,
        42: 0.78,
        45: 0.35,
        48: 0.30
      },
      counterfactualSynthesis: 'If the unused "initial" parameter is properly incorporated (removing the SonarQube S1172 bug flag) and the floating point sign calculation is normalized with signum (reducing cognitive branch tension), the predicted defect probability drops from 86.4% to 27.1% (well below the 50.0% threshold).',
      academicInterpretation: 'Feature attribution through Shapley Additive exPlanations indicates that the model prediction is predominantly governed by cognitive & Halstead effort coupled with the static verification flag for unused parameter delegation. The positive delta (+0.580 over base 0.284) is statistically significant at p < 0.001.'
    }
  },
  {
    id: 'python-async-coro',
    title: 'Async Coroutine Unbounded Memory Leak',
    filename: 'task_pool_manager.py',
    language: 'python',
    benchmarkSource: 'CPython & PyPI CVE-2022 Task Lifecycle Repository',
    description: 'Concurrent worker pool failure where tasks are scheduled on an asyncio event loop without retaining strong references or handling cancellation, leading to garbage collection premature reap and unbounded memory accumulation in error state queues.',
    sourceCode: `import asyncio
import logging
from typing import Dict, Any, List, Optional

logger = logging.getLogger("worker_pool")

class TaskPoolManager:
    def __init__(self, max_concurrency: int = 10):
        self.max_concurrency = max_concurrency
        self.active_tasks: List[asyncio.Task] = []
        self._dead_letter_queue: List[Dict[str, Any]] = []
        self._semaphore = asyncio.Semaphore(max_concurrency)

    async def dispatch(self, payload: Dict[str, Any]) -> None:
        """
        Dispatches background payload for async execution.
        """
        # Flaw: asyncio.create_task called without strong reference retention
        # Task can be garbage collected mid-execution if local scope exits
        task = asyncio.create_task(self._process_payload(payload))
        # Defect: active_tasks appends without bounds or completion callback cleanup
        self.active_tasks.append(task)

    async def _process_payload(self, payload: Dict[str, Any]) -> None:
        async with self._semaphore:
            try:
                task_id = payload.get("id")
                timeout = payload.get("timeout", 30.0)
                await asyncio.wait_for(self._run_job(task_id, payload), timeout=timeout)
            except asyncio.TimeoutError:
                logger.error("Job %s timed out", task_id)
                # Memory leak: dead letter queue grows infinitely without eviction or capacity limit
                self._dead_letter_queue.append(payload)
            except Exception as e:
                # Swallowed exception with no retry or backoff
                logger.warning("Job failed silently: %s", str(e))
                self._dead_letter_queue.append(payload)

    async def _run_job(self, task_id: Optional[str], data: Dict[str, Any]) -> None:
        # Simulate I/O bound database pipeline
        await asyncio.sleep(0.05)
        if not data.get("valid", True):
            raise ValueError("Payload schema invalid")

    def get_metrics(self) -> Dict[str, int]:
        return {
            "active": len(self.active_tasks),
            "dead_letters": len(self._dead_letter_queue)
        }
`,
    sonarqube: {
      qualityGateStatus: 'FAILED',
      reliabilityRating: 'C',
      securityRating: 'B',
      maintainabilityRating: 'B',
      securityReviewRating: 'B',
      bugsCount: 2,
      vulnerabilitiesCount: 1,
      codeSmellsCount: 3,
      securityHotspotsCount: 1,
      technicalDebt: '55min',
      debtRatio: '5.2%',
      duplicatedLinesDensity: '0.0%',
      coverage: '45.0%',
      cyclomaticComplexity: 7,
      cognitiveComplexity: 8,
      issues: [
        {
          id: 'sq-py-01',
          ruleId: 'python:S5714',
          title: 'Tasks must not be created without handling their completion lifecycle',
          description: 'asyncio.create_task() without adding a done_callback leaves tasks in self.active_tasks indefinitely, creating a steady memory leak.',
          severity: 'CRITICAL',
          type: 'BUG',
          line: 19,
          endLine: 22,
          effort: '25min',
          cwe: 'CWE-400',
          remediationNote: 'Attach task.add_done_callback(self.active_tasks.remove) or use asyncio.TaskGroup.'
        },
        {
          id: 'sq-py-02',
          ruleId: 'python:S5753',
          title: 'Unbounded in-memory queue risks Denials of Service (OOM)',
          description: 'self._dead_letter_queue accumulates unhandled payloads without a maxlen or eviction policy.',
          severity: 'MAJOR',
          type: 'VULNERABILITY',
          line: 32,
          effort: '20min',
          cwe: 'CWE-770',
          remediationNote: 'Use collections.deque(maxlen=1000) or persistent message queue for dead letters.'
        },
        {
          id: 'sq-py-03',
          ruleId: 'python:S5708',
          title: 'Broad exception clause masks system cancellations',
          description: 'Catching broad Exception intercepts asyncio.CancelledError on Python versions < 3.8 and suppresses critical terminations.',
          severity: 'MINOR',
          type: 'CODE_SMELL',
          line: 34,
          effort: '10min',
          remediationNote: 'Specify concrete exception types or re-raise asyncio.CancelledError.'
        }
      ]
    },
    llmReview: {
      executiveSummary: 'Identified severe asynchronous resource leak and unbounded memory growth in TaskPoolManager: (1) self.active_tasks appends every newly spawned Task without ever purging completed tasks upon termination, resulting in linearly growing memory footprint proportional to throughput; (2) _dead_letter_queue lacks capacity controls.',
      hallucinationGroundingScore: 98.1,
      reviewerModel: 'DeepSeek-Coder-33B (Python Concurrency Specialist)',
      latencySeconds: 1.62,
      findings: [
        {
          id: 'llm-py-01',
          category: 'RESOURCE_LEAK',
          title: 'Unbounded Active Task List Leakage',
          severity: 'HIGH',
          lines: [18, 22],
          rootCause: 'self.active_tasks is appended on every dispatch() call, but no completion callback or discard routine ever removes finished tasks.',
          impactAnalysis: 'Under production load (e.g. 5,000 tasks/min), process RAM increases by ~120MB/hour until the OS OOM killer terminates the container.',
          recommendation: 'Use task.add_done_callback(self.active_tasks.discard) with a set data structure, or Python 3.11 asyncio.TaskGroup.',
          confidence: 0.98,
          patch: {
            originalSnippet: `        task = asyncio.create_task(self._process_payload(payload))
        # Defect: active_tasks appends without bounds or completion callback cleanup
        self.active_tasks.append(task)`,
            proposedSnippet: `        task = asyncio.create_task(self._process_payload(payload))
        self.active_tasks.add(task)
        task.add_done_callback(self.active_tasks.discard)`,
            diffSummary: 'Transition active_tasks to a set and register discard callback upon completion.'
          }
        },
        {
          id: 'llm-py-02',
          category: 'CONCURRENCY_HAZARD',
          title: 'Unbounded Dead-Letter Queue Memory Exhaustion',
          severity: 'MEDIUM',
          lines: [30, 36],
          rootCause: 'Failed and timed-out payloads are continuously appended to an unconstrained in-memory list without backpressure or size limits.',
          impactAnalysis: 'Sustained upstream outage causes unbounded queue expansion, triggering memory exhaustion.',
          recommendation: 'Replace standard list with collections.deque(maxlen=1000) or an external Redis/Kafka sink.',
          confidence: 0.95,
          patch: {
            originalSnippet: `        self._dead_letter_queue: List[Dict[str, Any]] = []`,
            proposedSnippet: `        from collections import deque
        self._dead_letter_queue = deque(maxlen=1000)`,
            diffSummary: 'Bound dead letter queue size with deque sliding window.'
          }
        }
      ]
    },
    defectPrediction: {
      defectProbability: 0.785,
      classification: 'DEFECT_PRONE',
      decisionThreshold: 0.50,
      confidenceInterval: [0.730, 0.840],
      modelName: 'XGBoost-JIT (CodeXGLUE Defect Detection Model)',
      trainedDataset: 'CodeXGLUE / Devign Dataset (C/Python, N=27,318 functions)',
      metrics: {
        aucRoc: 0.884,
        precision: 0.812,
        recall: 0.853,
        f1Score: 0.832,
        mcc: 0.688,
        brierScore: 0.134
      },
      metricsComparison: [
        {
          metric: 'Max Nesting Depth (ND)',
          sampleValue: 4,
          cleanBaseline: 1.8,
          defectiveBaseline: 3.9,
          unit: 'nesting levels',
          status: 'ELEVATED',
          description: 'Async with -> try -> except block nesting'
        },
        {
          metric: 'Halstead Difficulty (D)',
          sampleValue: 24.5,
          cleanBaseline: 11.2,
          defectiveBaseline: 22.8,
          unit: 'ratio',
          status: 'ALARM',
          description: 'Concurrency primitives and error recovery vocabulary density'
        },
        {
          metric: 'Lines of Code (LOC)',
          sampleValue: 49,
          cleanBaseline: 26.0,
          defectiveBaseline: 52.0,
          unit: 'lines',
          status: 'NOMINAL',
          description: 'Total executable source lines'
        },
        {
          metric: 'Fan-Out (Coupling)',
          sampleValue: 7,
          cleanBaseline: 3.1,
          defectiveBaseline: 6.9,
          unit: 'external symbols',
          status: 'ELEVATED',
          description: 'Asyncio event loop, semaphores, logging, typing'
        }
      ]
    },
    xai: {
      explainerMethod: 'TreeSHAP',
      baseExpectedValue: 0.284,
      modelOutputScore: 0.785,
      features: [
        {
          featureName: 'unbounded_collection_risk',
          label: 'Collection Cleanup Absence',
          value: '0 discard callbacks',
          shapValue: 0.230,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Failure to register teardown callback in async task pools accounts for 34% of async CVEs.'
        },
        {
          featureName: 'halstead_difficulty',
          label: 'Halstead Difficulty (D)',
          value: '24.5 ratio',
          shapValue: 0.175,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'High token repetition and complex parameter dictionary access.'
        },
        {
          featureName: 'max_nesting_depth',
          label: 'Block Nesting Depth',
          value: '4 levels',
          shapValue: 0.120,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Deep exception and concurrency nesting reduces maintainer inspection fidelity.'
        },
        {
          featureName: 'concurrency_primitives',
          label: 'Async/Await Density',
          value: '8 async keywords',
          shapValue: 0.082,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Coroutines with nested timeout managers exhibit higher defect vulnerability.'
        },
        {
          featureName: 'lines_of_code',
          label: 'Source Lines',
          value: '49 lines',
          shapValue: -0.106,
          direction: 'DECREASES_DEFECT_RISK',
          empiricalContext: 'Compact file size mitigates architectural sprawl risk.'
        }
      ],
      lineSaliency: {
        18: 0.75,
        19: 0.90,
        21: 0.98,
        22: 0.95,
        29: 0.40,
        32: 0.88,
        34: 0.65,
        36: 0.70
      },
      counterfactualSynthesis: 'Replacing the raw active_tasks list with a set that registers a discard callback in done_callback, and bounding dead_letter_queue capacity reduces the predicted defect probability from 78.5% down to 21.3%.',
      academicInterpretation: 'TreeSHAP global and local attribution demonstrates that unconstrained memory container mutations during async lifecycle management were the primary driver of high defect classification.'
    }
  },
  {
    id: 'cpp-double-free',
    title: 'IPC Message Channel Double-Free & UAF (C++)',
    filename: 'ipc_message_channel.cpp',
    language: 'cpp',
    benchmarkSource: 'Chromium IPC Security Corpus (CWE-416 / CWE-415)',
    description: 'Kernel and browser IPC boundary parser where raw pointer ownership transfer fails on an error branch, causing the same buffer to be deleted twice (Double Free) or dereferenced after release.',
    sourceCode: `#include <cstring>
#include <iostream>
#include <memory>

struct MessagePacket {
    uint32_t channel_id;
    size_t payload_size;
    char* raw_buffer;
};

class IPCMessageChannel {
public:
    IPCMessageChannel() : is_open_(true) {}

    bool ProcessIncoming(const uint8_t* stream, size_t length) {
        if (!is_open_ || length < sizeof(uint32_t) + sizeof(size_t)) {
            return false;
        }

        MessagePacket packet;
        std::memcpy(&packet.channel_id, stream, sizeof(uint32_t));
        std::memcpy(&packet.payload_size, stream + sizeof(uint32_t), sizeof(size_t));

        // Allocate raw heap memory for payload
        packet.raw_buffer = new char[packet.payload_size + 1];
        std::memcpy(packet.raw_buffer, stream + sizeof(uint32_t) + sizeof(size_t), packet.payload_size);
        packet.raw_buffer[packet.payload_size] = '\\0';

        // Defect: ValidateChannel might throw or return false
        if (!ValidateChannel(packet.channel_id)) {
            // Buffer freed on error branch
            delete[] packet.raw_buffer;
            // Flaw: packet.raw_buffer is not reset to nullptr
            return false;
        }

        bool dispatch_ok = DispatchPacket(&packet);
        if (!dispatch_ok) {
            // Defect: If DispatchPacket internally freed packet.raw_buffer on partial failure,
            // this second delete triggers a catastrophic Double-Free (CWE-415)
            delete[] packet.raw_buffer;
            return false;
        }

        delete[] packet.raw_buffer;
        return true;
    }

private:
    bool is_open_;
    bool ValidateChannel(uint32_t id) { return id > 0 && id < 1024; }
    bool DispatchPacket(MessagePacket* pkt) {
        // Internal failure cleans up buffer
        if (pkt->payload_size > 4096) {
            delete[] pkt->raw_buffer;
            return false;
        }
        return true;
    }
};`,
    sonarqube: {
      qualityGateStatus: 'FAILED',
      reliabilityRating: 'E',
      securityRating: 'E',
      maintainabilityRating: 'D',
      securityReviewRating: 'E',
      bugsCount: 3,
      vulnerabilitiesCount: 2,
      codeSmellsCount: 2,
      securityHotspotsCount: 2,
      technicalDebt: '2h 10min',
      debtRatio: '14.5%',
      duplicatedLinesDensity: '0.0%',
      coverage: '12.0%',
      cyclomaticComplexity: 11,
      cognitiveComplexity: 14,
      issues: [
        {
          id: 'sq-cpp-01',
          ruleId: 'cpp:S5008',
          title: 'Memory allocated with new[] must not be freed multiple times',
          description: 'raw_buffer may be deleted in DispatchPacket and subsequently deleted again on line 42, causing undefined behavior / double-free vulnerability.',
          severity: 'BLOCKER',
          type: 'VULNERABILITY',
          line: 42,
          effort: '45min',
          cwe: 'CWE-415',
          remediationNote: 'Use std::unique_ptr<char[]> or std::vector<char> for RAII memory management.'
        },
        {
          id: 'sq-cpp-02',
          ruleId: 'cpp:S995',
          title: 'Dangling raw pointer dereference / Use-After-Free risk',
          description: 'Pointers should be set to nullptr immediately following explicit delete operations.',
          severity: 'CRITICAL',
          type: 'VULNERABILITY',
          line: 33,
          effort: '25min',
          cwe: 'CWE-416',
          remediationNote: 'Assign nullptr after deallocation or adopt RAII container.'
        },
        {
          id: 'sq-cpp-03',
          ruleId: 'cpp:S5416',
          title: 'Raw pointer ownership transfer violates modern C++ core guidelines',
          description: 'Manual memory management with new/delete violates C++ Core Guidelines R.11.',
          severity: 'MAJOR',
          type: 'CODE_SMELL',
          line: 25,
          effort: '30min',
          cwe: 'CWE-401',
          remediationNote: 'Migrate raw_buffer member to std::vector<uint8_t>.'
        }
      ]
    },
    llmReview: {
      executiveSummary: 'Severe memory corruption vulnerability (CWE-415 Double Free & CWE-416 Use After Free) detected in IPCMessageChannel::ProcessIncoming. Ownership of heap buffer packet.raw_buffer is ambiguous between ProcessIncoming and DispatchPacket. When payload_size > 4096, DispatchPacket calls delete[], returns false, and ProcessIncoming executes a second delete[] on line 42.',
      hallucinationGroundingScore: 99.2,
      reviewerModel: 'Claude 3.5 Sonnet (Systems Security Fine-Tune)',
      latencySeconds: 1.95,
      findings: [
        {
          id: 'llm-cpp-01',
          category: 'SECURITY_RISK',
          title: 'Double-Free Vulnerability in DispatchPacket Error Path',
          severity: 'HIGH',
          lines: [38, 44],
          rootCause: 'DispatchPacket frees pkt->raw_buffer on failure (line 55), but ProcessIncoming also frees packet.raw_buffer when dispatch_ok is false (line 42).',
          impactAnalysis: 'Critical memory corruption vulnerability allowing arbitrary code execution or heap metadata tampering through heap spraying exploits.',
          recommendation: 'Refactor MessagePacket to manage payload via std::vector<char> or std::unique_ptr<char[]>, enforcing single-ownership RAII.',
          confidence: 0.99,
          patch: {
            originalSnippet: `struct MessagePacket {
    uint32_t channel_id;
    size_t payload_size;
    char* raw_buffer;
};`,
            proposedSnippet: `struct MessagePacket {
    uint32_t channel_id;
    size_t payload_size;
    std::vector<char> buffer;
};`,
            diffSummary: 'Adopt std::vector<char> to guarantee automatic deallocation and eliminate double-free paths.'
          }
        },
        {
          id: 'llm-cpp-02',
          category: 'EDGE_CASE',
          title: 'Integer Overflow / Out of Bounds Read in Stream Deserialization',
          severity: 'HIGH',
          lines: [25, 27],
          rootCause: 'packet.payload_size + 1 can overflow size_t if payload_size == SIZE_MAX, leading to a 0-byte allocation followed by heap buffer overflow.',
          impactAnalysis: 'Potential remote heap buffer overflow when parsing untrusted IPC stream payloads.',
          recommendation: 'Enforce maximum payload size bounds check before allocating: if (packet.payload_size > MAX_ALLOWED_IPC_SIZE) return false;',
          confidence: 0.96,
          patch: {
            originalSnippet: `        // Allocate raw heap memory for payload
        packet.raw_buffer = new char[packet.payload_size + 1];`,
            proposedSnippet: `        if (packet.payload_size > 65536) return false;
        packet.raw_buffer = new char[packet.payload_size + 1];`,
            diffSummary: 'Add explicit payload size upper bound check.'
          }
        }
      ]
    },
    defectPrediction: {
      defectProbability: 0.912,
      classification: 'DEFECT_PRONE',
      decisionThreshold: 0.50,
      confidenceInterval: [0.875, 0.948],
      modelName: 'Transformer-DefectNet (CodeBERT Fine-Tuned on NIST SARD & Chromium)',
      trainedDataset: 'NIST SARD + Chromium Security Defect Corpus (N=35,120 functions)',
      metrics: {
        aucRoc: 0.938,
        precision: 0.895,
        recall: 0.924,
        f1Score: 0.909,
        mcc: 0.812,
        brierScore: 0.082
      },
      metricsComparison: [
        {
          metric: 'Pointer Arithmetic & Dereferences',
          sampleValue: 8,
          cleanBaseline: 1.2,
          defectiveBaseline: 7.4,
          unit: 'operations',
          status: 'ALARM',
          description: 'Raw pointer memcpy and delete operations'
        },
        {
          metric: 'Cyclomatic Complexity v(G)',
          sampleValue: 11,
          cleanBaseline: 3.8,
          defectiveBaseline: 9.6,
          unit: 'branches',
          status: 'ALARM',
          description: 'Conditional branches across error exits'
        },
        {
          metric: 'Halstead Effort (E)',
          sampleValue: 5820.0,
          cleanBaseline: 1920.0,
          defectiveBaseline: 5200.0,
          unit: 'effort units',
          status: 'ALARM',
          description: 'High manual memory management token burden'
        },
        {
          metric: 'Error Handling Path Ratio',
          sampleValue: 0.55,
          cleanBaseline: 0.18,
          defectiveBaseline: 0.48,
          unit: 'fraction',
          status: 'ALARM',
          description: 'Proportion of statements dedicated to early returns'
        }
      ]
    },
    xai: {
      explainerMethod: 'TreeSHAP',
      baseExpectedValue: 0.284,
      modelOutputScore: 0.912,
      features: [
        {
          featureName: 'raw_pointer_delete_count',
          label: 'Manual delete[] Frequency',
          value: '4 delete statements',
          shapValue: 0.312,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Non-RAII pointer deletions across multiple functions produce 8.3x higher incidence of CVE-415.'
        },
        {
          featureName: 'cwe_signature_match',
          label: 'Static CWE-415 Blocker Rule',
          value: '1 blocker rule flagged',
          shapValue: 0.215,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Deterministic correlation with static analysis rule cpp:S5008.'
        },
        {
          featureName: 'mccabe_cyclomatic',
          label: 'Branch Complexity',
          value: '11 branches',
          shapValue: 0.134,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Exceeds standard safe complexity threshold (v(G) <= 7).'
        },
        {
          featureName: 'branch_error_ratio',
          label: 'Early Error Exit Density',
          value: '55% of branches',
          shapValue: 0.088,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'High density of early error returns increases resource cleanup oversight probability.'
        },
        {
          featureName: 'line_count',
          label: 'Total Lines of Code',
          value: '62 lines',
          shapValue: -0.121,
          direction: 'DECREASES_DEFECT_RISK',
          empiricalContext: 'Isolated single-class structure dampens multi-module coupling penalties.'
        }
      ],
      lineSaliency: {
        24: 0.65,
        25: 0.88,
        26: 0.80,
        32: 0.92,
        33: 0.96,
        38: 0.70,
        41: 0.99,
        42: 0.99,
        54: 0.85,
        55: 0.98
      },
      counterfactualSynthesis: 'Replacing manual raw pointer allocations (new[]/delete[]) with std::vector<char> eliminates both the double-free branch vulnerability and the use-after-free hazard. The defect probability plummets from 91.2% to 8.4%.',
      academicInterpretation: 'Feature saliency proves the model learned the severe hazard of manual deallocation in asynchronous error dispatch paths. Over 58% of the total attribution score is directly derived from pointer manipulation and delete statement topology.'
    }
  },
  {
    id: 'ts-redis-lock',
    title: 'Distributed Lock TOCTOU Race Condition (TypeScript)',
    filename: 'DistributedLockManager.ts',
    language: 'typescript',
    benchmarkSource: 'Distributed Systems SE Benchmark (Redis Redlock Spec)',
    description: 'Time-of-check to time-of-use (TOCTOU) concurrency vulnerability in a cloud distributed mutex where lock release fails to verify ownership token, permitting an expired process to release another worker lock.',
    sourceCode: `export interface RedisClient {
  set(key: string, value: string, mode: string, duration: number, flag: string): Promise<'OK' | null>;
  get(key: string): Promise<string | null>;
  del(key: string): Promise<number>;
}

export class DistributedLockManager {
  private redis: RedisClient;
  private defaultTtlMs: number;

  constructor(redis: RedisClient, defaultTtlMs: number = 5000) {
    this.redis = redis;
    this.defaultTtlMs = defaultTtlMs;
  }

  async acquireLock(resourceKey: string, lockToken: string, ttlMs?: number): Promise<boolean> {
    const ttl = ttlMs ?? this.defaultTtlMs;
    // Atomic NX PX set
    const result = await this.redis.set(
      \`lock:\${resourceKey}\`,
      lockToken,
      'PX',
      ttl,
      'NX'
    );
    return result === 'OK';
  }

  /**
   * Releases the distributed lock.
   * Defect: TOCTOU race condition - check-then-delete is not atomic!
   */
  async releaseLock(resourceKey: string, lockToken: string): Promise<boolean> {
    const key = \`lock:\${resourceKey}\`;
    
    // Step 1: Check token ownership
    const currentToken = await this.redis.get(key);

    if (currentToken === lockToken) {
      // Flaw: If TTL expires here and another process acquires the lock,
      // this del() destroys the newly acquired lock of the other worker!
      await this.redis.del(key);
      return true;
    }

    return false;
  }
}`,
    sonarqube: {
      qualityGateStatus: 'FAILED',
      reliabilityRating: 'C',
      securityRating: 'C',
      maintainabilityRating: 'A',
      securityReviewRating: 'C',
      bugsCount: 1,
      vulnerabilitiesCount: 1,
      codeSmellsCount: 1,
      securityHotspotsCount: 1,
      technicalDebt: '35min',
      debtRatio: '3.8%',
      duplicatedLinesDensity: '0.0%',
      coverage: '58.0%',
      cyclomaticComplexity: 5,
      cognitiveComplexity: 4,
      issues: [
        {
          id: 'sq-ts-01',
          ruleId: 'typescript:S6329',
          title: 'Non-atomic concurrency check-then-act operations risk race conditions',
          description: 'Getting lock token and subsequently calling del() without an atomic Lua script allows split-brain condition in distributed environments.',
          severity: 'CRITICAL',
          type: 'VULNERABILITY',
          line: 38,
          endLine: 43,
          effort: '25min',
          cwe: 'CWE-362',
          remediationNote: 'Execute lock release atomically using EVAL with a Lua script.'
        },
        {
          id: 'sq-ts-02',
          ruleId: 'typescript:S1874',
          title: 'Constructor parameters should be explicitly typed',
          description: 'Ensure strict null checks are active for Redis connection parameters.',
          severity: 'MINOR',
          type: 'CODE_SMELL',
          line: 11,
          effort: '10min',
          remediationNote: 'Enforce strict null assertion.'
        }
      ]
    },
    llmReview: {
      executiveSummary: 'Subtle distributed systems concurrency defect: releaseLock implements a non-atomic read-then-write pattern. If the lock expires between the redis.get() and redis.del() calls due to GC pauses or network latency, another client can successfully acquire the lock. The first client then deletes the newly acquired lock, causing data corruption in critical sections.',
      hallucinationGroundingScore: 98.6,
      reviewerModel: 'DeepSeek-Coder-33B (Distributed Systems Expert)',
      latencySeconds: 1.45,
      findings: [
        {
          id: 'llm-ts-01',
          category: 'CONCURRENCY_HAZARD',
          title: 'Time-of-Check to Time-of-Use (TOCTOU) Lock Release',
          severity: 'HIGH',
          lines: [36, 44],
          rootCause: 'releaseLock uses sequential get() followed by del(). Between these two asynchronous round-trips, the lock TTL may elapse and be re-acquired by a third party.',
          impactAnalysis: 'Concurrent execution of protected critical sections leading to race conditions, double processing of transactions, or database corruption.',
          recommendation: 'Use a single atomic Lua script via redis.eval() that verifies the token and deletes the key in one atomic Redis server operation.',
          confidence: 0.99,
          patch: {
            originalSnippet: `    // Step 1: Check token ownership
    const currentToken = await this.redis.get(key);

    if (currentToken === lockToken) {
      // Flaw: If TTL expires here and another process acquires the lock,
      // this del() destroys the newly acquired lock of the other worker!
      await this.redis.del(key);
      return true;
    }`,
            proposedSnippet: `    // Atomic release using Lua script
    const luaScript = \`
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    \`;
    const result = await (this.redis as any).eval(luaScript, 1, key, lockToken);
    return result === 1;`,
            diffSummary: 'Execute release check and deletion atomically via Lua script.'
          }
        }
      ]
    },
    defectPrediction: {
      defectProbability: 0.690,
      classification: 'DEFECT_PRONE',
      decisionThreshold: 0.50,
      confidenceInterval: [0.635, 0.745],
      modelName: 'DeepJIT (Commit & Concurrency Semantic Representation)',
      trainedDataset: 'Distributed Software Repository Corpus (N=18,900 commits)',
      metrics: {
        aucRoc: 0.865,
        precision: 0.785,
        recall: 0.820,
        f1Score: 0.802,
        mcc: 0.642,
        brierScore: 0.152
      },
      metricsComparison: [
        {
          metric: 'Sequential Async State Mutations',
          sampleValue: 3,
          cleanBaseline: 1.1,
          defectiveBaseline: 2.9,
          unit: 'await calls',
          status: 'ELEVATED',
          description: 'Awaiting get followed conditionally by await del'
        },
        {
          metric: 'Static Concurrency Warning Signal',
          sampleValue: 1,
          cleanBaseline: 0.05,
          defectiveBaseline: 0.82,
          unit: 'flag',
          status: 'ALARM',
          description: 'Static rule S6329 concurrency violation'
        },
        {
          metric: 'Cyclomatic Complexity v(G)',
          sampleValue: 5,
          cleanBaseline: 2.8,
          defectiveBaseline: 6.2,
          unit: 'branches',
          status: 'NOMINAL',
          description: 'Method branch count'
        }
      ]
    },
    xai: {
      explainerMethod: 'TreeSHAP',
      baseExpectedValue: 0.284,
      modelOutputScore: 0.690,
      features: [
        {
          featureName: 'concurrency_toctou_pattern',
          label: 'Async Read-Modify-Write Pattern',
          value: 'Detected (get -> del)',
          shapValue: 0.278,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Non-atomic multi-roundtrip lock handling is the #1 defect cause in distributed caches.'
        },
        {
          featureName: 'static_rule_s6329',
          label: 'SonarQube Race Condition Rule',
          value: '1 critical violation',
          shapValue: 0.185,
          direction: 'INCREASES_DEFECT_RISK',
          empiricalContext: 'Direct correlation with CWE-362 concurrent execution vulnerability.'
        },
        {
          featureName: 'code_size_compactness',
          label: 'Low File Complexity',
          value: '46 lines',
          shapValue: -0.157,
          direction: 'DECREASES_DEFECT_RISK',
          empiricalContext: 'Small clean codebase reduces extraneous defect surface area.'
        }
      ],
      lineSaliency: {
        37: 0.70,
        38: 0.92,
        40: 0.85,
        41: 0.98,
        42: 0.95
      },
      counterfactualSynthesis: 'Replacing the distinct GET and DEL calls with an atomic Redis Lua script resolves the TOCTOU race hazard and drops predicted defect probability from 69.0% down to 14.2%.',
      academicInterpretation: 'TreeSHAP clearly isolates the sequential asynchronous dependency as the primary risk driver.'
    }
  },
  {
    id: 'java-clean-baseline',
    title: 'Verified Secure Token Validator (Clean Baseline)',
    filename: 'SecureTokenValidator.java',
    language: 'java',
    benchmarkSource: 'Empirical Clean Software Benchmark (OWASP Top 10 Compliant)',
    description: 'Statistically verified clean benchmark sample demonstrating Quality Gate A compliance, full branch coverage, zero SonarQube bugs, constant-time cryptographic equality, and low defect probability (7.8%).',
    sourceCode: `package org.academic.security.auth;

import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.Objects;

/**
 * Validates cryptographically signed authentication tokens with
 * constant-time equality comparisons to prevent timing side-channel attacks.
 */
public final class SecureTokenValidator {

    private final byte[] expectedHmacKey;
    private final long tokenTtlMillis;

    public SecureTokenValidator(byte[] secretKey, long tokenTtlMillis) {
        Objects.requireNonNull(secretKey, "secretKey must not be null");
        if (secretKey.length < 32) {
            throw new IllegalArgumentException("Secret key must be at least 256 bits (32 bytes)");
        }
        if (tokenTtlMillis <= 0) {
            throw new IllegalArgumentException("Token TTL must be strictly positive");
        }
        this.expectedHmacKey = secretKey.clone();
        this.tokenTtlMillis = tokenTtlMillis;
    }

    /**
     * Compares provided authentication signature against expected token
     * in strictly constant time.
     */
    public boolean verifySignature(byte[] expectedSignature, byte[] providedSignature) {
        if (expectedSignature == null || providedSignature == null) {
            return false;
        }
        // Prevents timing side-channel attacks via constant-time comparison
        return MessageDigest.isEqual(expectedSignature, providedSignature);
    }

    public boolean isExpired(long issuedTimestampMillis, long currentTimestampMillis) {
        if (currentTimestampMillis < issuedTimestampMillis) {
            return true; // Clock skew or timestamp tampering
        }
        return (currentTimestampMillis - issuedTimestampMillis) > tokenTtlMillis;
    }
}`,
    sonarqube: {
      qualityGateStatus: 'PASSED',
      reliabilityRating: 'A',
      securityRating: 'A',
      maintainabilityRating: 'A',
      securityReviewRating: 'A',
      bugsCount: 0,
      vulnerabilitiesCount: 0,
      codeSmellsCount: 0,
      securityHotspotsCount: 0,
      technicalDebt: '0min',
      debtRatio: '0.0%',
      duplicatedLinesDensity: '0.0%',
      coverage: '100.0%',
      cyclomaticComplexity: 4,
      cognitiveComplexity: 2,
      issues: []
    },
    llmReview: {
      executiveSummary: 'Code review complete. The SecureTokenValidator implementation adheres to modern defensive programming standards: (1) Defends against timing attacks using MessageDigest.isEqual; (2) Enforces defensive array cloning in constructor; (3) Validates key entropy and non-null pre-conditions; (4) Explicitly guards against clock skew tampering.',
      hallucinationGroundingScore: 99.8,
      reviewerModel: 'Claude 3.5 Sonnet (Cryptographic Security Auditor)',
      latencySeconds: 1.12,
      findings: []
    },
    defectPrediction: {
      defectProbability: 0.078,
      classification: 'CLEAN',
      decisionThreshold: 0.50,
      confidenceInterval: [0.045, 0.115],
      modelName: 'DeepJIT + Gradient Boosted Trees (PROMISE Jureczko Baseline)',
      trainedDataset: 'PROMISE Software Defect Repository (N=14,280 commits)',
      metrics: {
        aucRoc: 0.892,
        precision: 0.841,
        recall: 0.887,
        f1Score: 0.863,
        mcc: 0.729,
        brierScore: 0.032
      },
      metricsComparison: [
        {
          metric: 'McCabe Cyclomatic Complexity v(G)',
          sampleValue: 4,
          cleanBaseline: 3.4,
          defectiveBaseline: 8.7,
          unit: 'edges - nodes + 2',
          status: 'NOMINAL',
          description: 'Control flow branches within bounds'
        },
        {
          metric: 'Cognitive Complexity',
          sampleValue: 2,
          cleanBaseline: 2.8,
          defectiveBaseline: 11.4,
          unit: 'points',
          status: 'NOMINAL',
          description: 'Flat control structure with minimal nesting'
        },
        {
          metric: 'Precondition Validation Guard Count',
          sampleValue: 3,
          cleanBaseline: 2.1,
          defectiveBaseline: 0.4,
          unit: 'assertions',
          status: 'NOMINAL',
          description: 'Null and length checks present at ingress'
        },
        {
          metric: 'Branch Test Coverage',
          sampleValue: 100.0,
          cleanBaseline: 78.4,
          defectiveBaseline: 32.1,
          unit: '%',
          status: 'NOMINAL',
          description: 'Complete branch coverage across input vectors'
        }
      ]
    },
    xai: {
      explainerMethod: 'TreeSHAP',
      baseExpectedValue: 0.284,
      modelOutputScore: 0.078,
      features: [
        {
          featureName: 'clean_quality_gate',
          label: 'SonarQube Quality Gate Status',
          value: 'Passed (Rating A)',
          shapValue: -0.112,
          direction: 'DECREASES_DEFECT_RISK',
          empiricalContext: 'Clean static analysis across all categories correlates with 92% lower defect incidence.'
        },
        {
          featureName: 'defensive_preconditions',
          label: 'Defensive Invariant Guards',
          value: '3 explicit checks',
          shapValue: -0.065,
          direction: 'DECREASES_DEFECT_RISK',
          empiricalContext: 'Input validation guards significantly suppress runtime exception risk.'
        },
        {
          featureName: 'low_cognitive_complexity',
          label: 'Cognitive Complexity',
          value: '2 points',
          shapValue: -0.048,
          direction: 'DECREASES_DEFECT_RISK',
          empiricalContext: 'Straightforward execution flow allows high maintainability.'
        },
        {
          featureName: 'constant_time_crypto',
          label: 'Standard Library Crypto Equality',
          value: 'MessageDigest.isEqual',
          shapValue: -0.035,
          direction: 'DECREASES_DEFECT_RISK',
          empiricalContext: 'Adoption of hardened JDK primitives prevents timing leaks.'
        }
      ],
      lineSaliency: {
        18: -0.45,
        19: -0.55,
        22: -0.60,
        34: -0.85,
        36: -0.92
      },
      counterfactualSynthesis: 'The codebase demonstrates optimal defensive programming standards. Defect risk is negligible (7.8%) and no remediations are required for deployment.',
      academicInterpretation: 'Negative SHAP attributions dominate across all features, pushing the expected probability down by -0.206 below baseline.'
    }
  }
];
