import { MAP_FORMAT_VERSION, type ConceptMap } from '../domain/map'

export const sampleMap: ConceptMap = {
  version: MAP_FORMAT_VERSION,
  categories: [
    { id: 'bilinear-forms', name: 'Bilinear forms' },
    { id: 'intro-group-theory', name: 'Intro to group theory' },
  ],
  nodes: [
    {
      id: 'vector-spaces',
      title: 'Vector spaces',
      description: 'The setting for linear algebra',
      notes:
        'A set with vector addition and scalar multiplication satisfying the vector space axioms.',
      examples: [
        {
          id: 'vector-spaces-r2',
          prompt: 'Why is R² a vector space over R?',
          solution:
            'Coordinate-wise addition and scalar multiplication stay in R² and satisfy the vector-space axioms, with (0, 0) as the zero vector.',
        },
      ],
      position: { x: 70, y: 235 },
      color: 'blue',
      categoryId: 'bilinear-forms',
    },
    {
      id: 'bilinear-forms',
      title: 'Bilinear forms',
      description: 'Linear in each of two inputs',
      notes: 'A function that is linear in each of two vector arguments.',
      examples: [
        {
          id: 'bilinear-dot-product',
          prompt: 'Show that b(x, y) = x₁y₁ + x₂y₂ is bilinear.',
          solution:
            'Holding either input fixed, addition distributes and scalars factor out of the formula. Therefore the map is linear in each argument separately.',
        },
      ],
      position: { x: 355, y: 80 },
      color: 'violet',
      categoryId: 'bilinear-forms',
    },
    {
      id: 'inner-products',
      title: 'Inner products',
      description: 'Bilinear forms that measure geometry',
      notes:
        'A positive-definite bilinear or sesquilinear form that measures angles and lengths.',
      examples: [
        {
          id: 'inner-product-standard',
          prompt: 'Compute the standard inner product of (1, 2) and (3, −1).',
          solution: 'The inner product is 1·3 + 2·(−1) = 1.',
        },
      ],
      position: { x: 355, y: 315 },
      color: 'green',
      categoryId: 'bilinear-forms',
    },
    {
      id: 'norms',
      title: 'Norms',
      description: 'A notion of vector length',
      notes: 'A function that assigns a non-negative length to each vector.',
      examples: [
        {
          id: 'norm-three-four',
          prompt: 'Find the Euclidean norm of (3, 4).',
          solution: '||(3, 4)|| = √(3² + 4²) = √25 = 5.',
        },
      ],
      position: { x: 670, y: 175 },
      color: 'amber',
      categoryId: 'bilinear-forms',
    },
    {
      id: 'orthogonality',
      title: 'Orthogonality',
      description: 'Perpendicularity defined by an inner product',
      notes: 'Two vectors are orthogonal when their inner product is zero.',
      examples: [
        {
          id: 'orthogonality-check',
          prompt: 'Are (1, 1) and (1, −1) orthogonal?',
          solution:
            'Yes. Their standard inner product is 1·1 + 1·(−1) = 0.',
        },
      ],
      position: { x: 670, y: 395 },
      color: 'rose',
      categoryId: 'bilinear-forms',
    },
    {
      id: 'b-tilde',
      title: 'The map b̃: V → V*',
      description: 'The dual-space map induced by a bilinear form',
      notes:
        'For b: V × V → F, the map b̃ sends x to the functional y ↦ b(x, y).',
      examples: [
        {
          id: 'b-tilde-standard-dot',
          prompt: 'What functional does b̃ assign to x = (2, 1) for the standard dot product?',
          solution:
            'It assigns the functional b̃(x)(y) = 2y₁ + y₂. In other words, b̃(2, 1) takes a vector y and returns its dot product with (2, 1).',
        },
      ],
      position: { x: 650, y: 575 },
      color: 'violet',
      categoryId: 'bilinear-forms',
    },
    {
      id: 'orthogonal-complements',
      title: 'Orthogonal complements',
      description: 'Vectors orthogonal to an entire subspace',
      notes:
        'For a subspace W, W⊥ consists of every vector orthogonal to all of W.',
      examples: [
        {
          id: 'orthogonal-complement-x-axis',
          prompt: 'What is the orthogonal complement of the x-axis in R²?',
          solution:
            'A vector (a, b) is orthogonal to every (x, 0) exactly when ax = 0 for every x, so a = 0. The complement is the y-axis.',
        },
      ],
      position: { x: 355, y: 610 },
      color: 'rose',
      categoryId: 'bilinear-forms',
    },
    {
      id: 'group-theory',
      title: 'Group theory',
      description: 'The study of algebraic symmetry',
      notes:
        'Group theory studies sets equipped with an associative operation, an identity, and inverses.',
      examples: [
        {
          id: 'group-theory-symmetry',
          prompt: 'How do the symmetries of a square illustrate group theory?',
          solution:
            'Rotations and reflections can be composed, composition is associative, doing nothing is an identity, and every symmetry has an inverse. Together they form a group.',
        },
      ],
      position: { x: 980, y: 80 },
      color: 'blue',
      categoryId: 'intro-group-theory',
    },
    {
      id: 'groups',
      title: 'Groups',
      description: 'Sets with one invertible associative operation',
      notes:
        'A group is a set G with an associative binary operation, an identity element, and an inverse for every element.',
      examples: [
        {
          id: 'groups-integers',
          prompt: 'Why do the integers form a group under addition?',
          solution:
            'Integer addition is associative and closed, 0 is the identity, and every integer n has the additive inverse −n.',
        },
      ],
      position: { x: 850, y: 250 },
      color: 'green',
      categoryId: 'intro-group-theory',
    },
    {
      id: 'subgroups',
      title: 'Subgroups',
      description: 'Groups contained inside other groups',
      notes:
        'A subgroup is a subset closed under the group operation and inverses, and is itself a group.',
      examples: [
        {
          id: 'subgroups-even-integers',
          prompt: 'Show that the even integers form a subgroup of the integers under addition.',
          solution:
            'The set contains 0, the sum of two even integers is even, and the additive inverse of an even integer is even.',
        },
      ],
      position: { x: 1090, y: 285 },
      color: 'amber',
      categoryId: 'intro-group-theory',
    },
    {
      id: 'homomorphisms',
      title: 'Homomorphisms',
      description: 'Maps that preserve group structure',
      notes:
        'A group homomorphism f: G → H satisfies f(ab) = f(a)f(b) for all a and b in G.',
      examples: [
        {
          id: 'homomorphism-parity',
          prompt: 'Why is f(n) = n mod 2 a homomorphism from Z to Z₂?',
          solution:
            'Because f(m + n) = (m + n) mod 2 equals (m mod 2) + (n mod 2) in Z₂, so the operation is preserved.',
        },
      ],
      position: { x: 880, y: 470 },
      color: 'slate',
      categoryId: 'intro-group-theory',
    },
    {
      id: 'annihilators',
      title: 'Annihilators',
      description: 'Dual objects that vanish on a chosen subset',
      notes:
        'An annihilator collects the characters or linear functionals that vanish on a subgroup or subspace.',
      examples: [
        {
          id: 'annihilator-x-axis',
          prompt: 'Find the annihilator of the x-axis in (R²)*.',
          solution:
            'A functional f(x, y) = ax + by vanishes on every (x, 0) exactly when a = 0. Thus the annihilator consists of the functionals f(x, y) = by.',
        },
      ],
      position: { x: 1120, y: 520 },
      color: 'violet',
      categoryId: 'intro-group-theory',
    },
  ],
  connections: [
    {
      id: 'vector-to-bilinear',
      sourceNodeId: 'vector-spaces',
      targetNodeId: 'bilinear-forms',
      label: 'supports',
      description: 'Bilinear forms are defined on vector spaces.',
      notes: 'A bilinear form takes two vectors from a vector space and returns a scalar.',
      color: 'slate',
      directed: true,
    },
    {
      id: 'bilinear-to-inner',
      sourceNodeId: 'bilinear-forms',
      targetNodeId: 'inner-products',
      label: 'with extra axioms',
      description: 'Inner products are bilinear forms with additional structure.',
      notes: 'Over the real numbers, an inner product is symmetric and positive-definite in addition to being bilinear.',
      color: 'violet',
      directed: true,
    },
    {
      id: 'vector-to-inner',
      sourceNodeId: 'vector-spaces',
      targetNodeId: 'inner-products',
      label: 'equipped with',
      description: 'A vector space may be equipped with an inner product.',
      notes: 'Adding an inner product gives a vector space geometric notions such as length and angle.',
      color: 'blue',
      directed: true,
    },
    {
      id: 'inner-to-norm',
      sourceNodeId: 'inner-products',
      targetNodeId: 'norms',
      label: 'induces',
      description: 'Every inner product induces a norm.',
      notes: 'The induced norm is defined by ||v|| = sqrt(⟨v, v⟩).',
      color: 'green',
      directed: true,
    },
    {
      id: 'inner-to-orthogonal',
      sourceNodeId: 'inner-products',
      targetNodeId: 'orthogonality',
      label: 'defines',
      description: 'An inner product determines when vectors are orthogonal.',
      notes: 'Vectors u and v are orthogonal exactly when ⟨u, v⟩ = 0.',
      color: 'rose',
      directed: true,
    },
    {
      id: 'norm-to-orthogonal',
      sourceNodeId: 'norms',
      targetNodeId: 'orthogonality',
      label: 'geometry',
      description: 'Norms and orthogonality describe related geometric structure.',
      notes: 'This relationship is undirected because neither concept alone generally determines the other.',
      color: 'amber',
      directed: false,
    },
    {
      id: 'inner-to-b-tilde',
      sourceNodeId: 'inner-products',
      targetNodeId: 'b-tilde',
      label: 'represented by',
      description: 'An inner product produces a map from vectors to linear functionals.',
      notes: 'Fixing the first input of b gives the functional y ↦ b(x, y), which is b̃(x).',
      color: 'green',
      directed: true,
    },
    {
      id: 'orthogonal-to-b-tilde',
      sourceNodeId: 'orthogonal-complements',
      targetNodeId: 'b-tilde',
      label: 'W⊥ via b̃',
      description: 'The map b̃ expresses orthogonal complements in the dual space.',
      notes: 'A vector lies in W⊥ precisely when its associated functional under b̃ vanishes on W.',
      color: 'rose',
      directed: true,
    },
    {
      id: 'group-theory-to-groups',
      sourceNodeId: 'group-theory',
      targetNodeId: 'groups',
      label: 'studies',
      description: 'Groups are the central objects studied in group theory.',
      notes: 'Group theory studies groups, their substructures, and structure-preserving maps between them.',
      color: 'blue',
      directed: true,
    },
    {
      id: 'groups-to-subgroups',
      sourceNodeId: 'groups',
      targetNodeId: 'subgroups',
      label: 'contain',
      description: 'A group can contain smaller groups as subgroups.',
      notes: 'A subgroup uses the same operation as its containing group.',
      color: 'amber',
      directed: true,
    },
    {
      id: 'groups-to-homomorphisms',
      sourceNodeId: 'groups',
      targetNodeId: 'homomorphisms',
      label: 'mapped by',
      description: 'Homomorphisms are the structure-preserving maps between groups.',
      notes: 'A homomorphism preserves the group operation.',
      color: 'slate',
      directed: true,
    },
    {
      id: 'subgroups-to-annihilators',
      sourceNodeId: 'subgroups',
      targetNodeId: 'annihilators',
      label: 'determine',
      description: 'A chosen subgroup or subspace determines an annihilator.',
      notes: 'The annihilator contains the dual objects that vanish on every element of the chosen subset.',
      color: 'violet',
      directed: true,
    },
    {
      id: 'annihilator-to-b-tilde',
      sourceNodeId: 'annihilators',
      targetNodeId: 'b-tilde',
      label: 'Ann(b̃(W))',
      description: 'The bilinear-form map connects annihilators and orthogonal complements.',
      notes: 'For a subspace W, its orthogonal complement is the annihilator of b̃(W): W⊥ = Ann(b̃(W)), after identifying V with its double dual.',
      color: 'violet',
      directed: true,
    },
  ],
}
