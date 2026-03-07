import { prisma } from '../database';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';

interface TopicNode {
  id: string;
  name: string;
  importance: number;
  x?: number;
  y?: number;
  level: number;
  subtopics: string[];
}

interface TopicEdge {
  source: string;
  target: string;
  relationshipType: string;
  strength: number;
}

interface KnowledgeGraphData {
  nodes: TopicNode[];
  edges: TopicEdge[];
  metadata: {
    totalTopics: number;
    totalRelations: number;
    lastUpdated: Date;
  };
}

export class KnowledgeGraphService {
  /**
   * Build or update knowledge graph for a course
   */
  static async buildKnowledgeGraph(courseId: string): Promise<KnowledgeGraphData> {
    try {
      // Get all topics for the course
      const topics = await prisma.extractedTopic.findMany({
        where: { courseId },
        include: {
          subtopics: true,
          relatedFrom: {
            include: { toTopic: true }
          },
          relatedTo: {
            include: { fromTopic: true }
          }
        }
      });

      if (topics.length === 0) {
        return {
          nodes: [],
          edges: [],
          metadata: { totalTopics: 0, totalRelations: 0, lastUpdated: new Date() }
        };
      }

      // Build nodes
      const nodes: TopicNode[] = topics.map((topic, index) => ({
        id: topic.id,
        name: topic.name,
        importance: topic.importanceScore,
        level: this.calculateTopicLevel(topic, topics),
        subtopics: topic.subtopics.map(s => s.name),
        // Position calculation for visualization
        x: Math.cos((2 * Math.PI * index) / topics.length) * 300 + 400,
        y: Math.sin((2 * Math.PI * index) / topics.length) * 300 + 300
      }));

      // Build edges from existing relations
      const edges: TopicEdge[] = [];
      const edgeSet = new Set<string>();

      for (const topic of topics) {
        for (const relation of topic.relatedFrom) {
          const key = `${relation.fromTopicId}-${relation.toTopicId}`;
          if (!edgeSet.has(key)) {
            edges.push({
              source: relation.fromTopicId,
              target: relation.toTopicId,
              relationshipType: relation.relationshipType,
              strength: relation.strength
            });
            edgeSet.add(key);
          }
        }
      }

      // If no relations exist, use AI to detect relationships
      if (edges.length === 0 && topics.length > 1) {
        const aiRelations = await this.detectTopicRelationships(topics);
        edges.push(...aiRelations);
        
        // Save detected relations to database
        for (const edge of aiRelations) {
          await prisma.topicRelation.upsert({
            where: {
              fromTopicId_toTopicId: {
                fromTopicId: edge.source,
                toTopicId: edge.target
              }
            },
            update: {
              relationshipType: edge.relationshipType,
              strength: edge.strength
            },
            create: {
              fromTopicId: edge.source,
              toTopicId: edge.target,
              relationshipType: edge.relationshipType,
              strength: edge.strength
            }
          });
        }
      }

      // Apply force-directed layout
      const layoutedNodes = this.applyForceLayout(nodes, edges);

      const graphData: KnowledgeGraphData = {
        nodes: layoutedNodes,
        edges,
        metadata: {
          totalTopics: nodes.length,
          totalRelations: edges.length,
          lastUpdated: new Date()
        }
      };

      // Save to database
      await prisma.knowledgeGraph.upsert({
        where: { courseId },
        update: {
          nodes: JSON.parse(JSON.stringify(graphData.nodes)),
          edges: JSON.parse(JSON.stringify(graphData.edges)),
          metadata: JSON.parse(JSON.stringify(graphData.metadata)),
          lastUpdated: new Date()
        },
        create: {
          courseId,
          nodes: JSON.parse(JSON.stringify(graphData.nodes)),
          edges: JSON.parse(JSON.stringify(graphData.edges)),
          metadata: JSON.parse(JSON.stringify(graphData.metadata))
        }
      });

      return graphData;
    } catch (error) {
      logger.error('Error building knowledge graph:', error);
      throw error;
    }
  }

  /**
   * Get knowledge graph for a course
   */
  static async getKnowledgeGraph(courseId: string): Promise<KnowledgeGraphData | null> {
    try {
      const graph = await prisma.knowledgeGraph.findUnique({
        where: { courseId }
      });

      if (!graph) {
        // Build if doesn't exist
        return this.buildKnowledgeGraph(courseId);
      }

      return {
        nodes: graph.nodes as unknown as TopicNode[],
        edges: graph.edges as unknown as TopicEdge[],
        metadata: graph.metadata as any
      };
    } catch (error) {
      logger.error('Error getting knowledge graph:', error);
      throw error;
    }
  }

  /**
   * Use AI to detect topic relationships
   */
  private static async detectTopicRelationships(
    topics: Array<{ id: string; name: string; description?: string | null }>
  ): Promise<TopicEdge[]> {
    try {
      const topicList = topics.map(t => `${t.name}: ${t.description || 'No description'}`).join('\n');
      
      const systemPrompt = `You are an expert at identifying relationships between academic concepts.
Analyze these topics and identify meaningful relationships between them.

Return a JSON array of relationships:
[
  {
    "source": "Topic Name 1",
    "target": "Topic Name 2", 
    "relationshipType": "prerequisite|builds_on|related|part_of|leads_to",
    "strength": 0.1 to 1.0
  }
]

Relationship types:
- prerequisite: source must be learned before target
- builds_on: target extends concepts from source
- related: topics are conceptually related
- part_of: source is a subtopic of target
- leads_to: learning source naturally leads to target

Only include strong, meaningful relationships. Return empty array if no clear relationships exist.`;

      const response = await AIService.chat(systemPrompt, `Topics:\n${topicList}`);
      
      try {
        const relations = JSON.parse(response);
        
        // Map topic names to IDs
        const topicMap = new Map(topics.map(t => [t.name.toLowerCase(), t.id]));
        
        return relations
          .filter((r: any) => 
            topicMap.has(r.source.toLowerCase()) && 
            topicMap.has(r.target.toLowerCase())
          )
          .map((r: any) => ({
            source: topicMap.get(r.source.toLowerCase())!,
            target: topicMap.get(r.target.toLowerCase())!,
            relationshipType: r.relationshipType || 'related',
            strength: Math.min(1, Math.max(0.1, r.strength || 0.5))
          }));
      } catch {
        return [];
      }
    } catch (error) {
      logger.error('Error detecting topic relationships:', error);
      return [];
    }
  }

  /**
   * Calculate topic level (depth in hierarchy)
   */
  private static calculateTopicLevel(
    topic: any,
    allTopics: any[]
  ): number {
    // Count incoming prerequisite edges to determine level
    const incomingPrereqs = topic.relatedTo?.filter(
      (r: any) => r.relationshipType === 'prerequisite' || r.relationshipType === 'builds_on'
    ).length || 0;
    
    return Math.min(incomingPrereqs, 3); // Cap at level 3
  }

  /**
   * Simple force-directed layout algorithm
   */
  private static applyForceLayout(
    nodes: TopicNode[],
    edges: TopicEdge[]
  ): TopicNode[] {
    const iterations = 50;
    const k = 100; // Ideal distance
    const gravity = 0.1;
    const centerX = 400;
    const centerY = 300;

    // Create adjacency map
    const adjacency = new Map<string, Set<string>>();
    for (const node of nodes) {
      adjacency.set(node.id, new Set());
    }
    for (const edge of edges) {
      adjacency.get(edge.source)?.add(edge.target);
      adjacency.get(edge.target)?.add(edge.source);
    }

    for (let iter = 0; iter < iterations; iter++) {
      const forces = new Map<string, { fx: number; fy: number }>();
      
      // Initialize forces
      for (const node of nodes) {
        forces.set(node.id, { fx: 0, fy: 0 });
      }

      // Repulsive forces between all pairs
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const n1 = nodes[i];
          const n2 = nodes[j];
          const dx = (n2.x || 0) - (n1.x || 0);
          const dy = (n2.y || 0) - (n1.y || 0);
          const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
          const force = (k * k) / dist;
          
          const f1 = forces.get(n1.id)!;
          const f2 = forces.get(n2.id)!;
          f1.fx -= (force * dx) / dist;
          f1.fy -= (force * dy) / dist;
          f2.fx += (force * dx) / dist;
          f2.fy += (force * dy) / dist;
        }
      }

      // Attractive forces for connected nodes
      for (const edge of edges) {
        const n1 = nodes.find(n => n.id === edge.source);
        const n2 = nodes.find(n => n.id === edge.target);
        if (!n1 || !n2) continue;

        const dx = (n2.x || 0) - (n1.x || 0);
        const dy = (n2.y || 0) - (n1.y || 0);
        const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        const force = (dist * dist) / k;
        
        const f1 = forces.get(n1.id)!;
        const f2 = forces.get(n2.id)!;
        f1.fx += (force * dx) / dist * edge.strength;
        f1.fy += (force * dy) / dist * edge.strength;
        f2.fx -= (force * dx) / dist * edge.strength;
        f2.fy -= (force * dy) / dist * edge.strength;
      }

      // Gravity towards center
      for (const node of nodes) {
        const f = forces.get(node.id)!;
        f.fx += gravity * (centerX - (node.x || 0));
        f.fy += gravity * (centerY - (node.y || 0));
      }

      // Apply forces
      const cooling = 1 - iter / iterations;
      for (const node of nodes) {
        const f = forces.get(node.id)!;
        node.x = (node.x || 0) + f.fx * cooling * 0.1;
        node.y = (node.y || 0) + f.fy * cooling * 0.1;
        
        // Keep within bounds
        node.x = Math.max(50, Math.min(750, node.x));
        node.y = Math.max(50, Math.min(550, node.y));
      }
    }

    return nodes;
  }

  /**
   * Get topic hierarchy (tree structure)
   */
  static async getTopicHierarchy(courseId: string): Promise<any> {
    const topics = await prisma.extractedTopic.findMany({
      where: { courseId },
      include: {
        subtopics: true,
        relatedFrom: {
          where: {
            relationshipType: { in: ['part_of', 'builds_on'] }
          },
          include: { toTopic: true }
        }
      },
      orderBy: { importanceScore: 'desc' }
    });

    // Build tree structure
    const rootTopics = topics.filter(t => 
      !t.relatedFrom.some(r => r.relationshipType === 'part_of')
    );

    const buildTree = (topic: any): any => ({
      id: topic.id,
      name: topic.name,
      importance: topic.importanceScore,
      subtopics: topic.subtopics.map((s: any) => s.name),
      children: topics
        .filter(t => t.relatedFrom.some(r => 
          r.relationshipType === 'part_of' && r.toTopicId === topic.id
        ))
        .map(buildTree)
    });

    return rootTopics.map(buildTree);
  }
}
