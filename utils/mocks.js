export function getMockData(query) {
    const mockRules = [
      {
        content: "Rule 101.1: Whenever a card's text directly contradicts these rules, the card takes precedence.",
        score: 0.85,
        collection: "rules"
      },
      {
        content: "Rule 104.3a: A player can concede the game at any time. A player who concedes leaves the game immediately.",
        score: 0.75,
        collection: "rules"
      }
    ];

    const mockRulings = [
      {
        content: `Card: Lightning Bolt\nRulings: Lightning Bolt deals 3 damage to any target. This is instant speed.`,
        score: 0.80,
        collection: "rulings"
      }
    ];

    const mockCards = [
      {
        content: `Card: Black Lotus\nType: Artifact\nText: Tap, Sacrifice: Add three mana of any one color.\nMana Cost: 0`,
        score: 0.90,
        collection: "cards"
      },
      {
        content: `Card: Lightning Bolt\nType: Instant\nText: Lightning Bolt deals 3 damage to any target.\nMana Cost: R`,
        score: 0.85,
        collection: "cards"
      }
    ];

    return {
      rules: mockRules,
      rulings: mockRulings,
      cards: mockCards
    };
}

export function mockAnswer(query, contextStr) {
    
    const mockAnswer = `Based on the available MTG information, here's what I found about "${query}":

    ${contextStr}

    This is a mock response since no Anthropic API key was provided. The actual implementation would use Claude to generate a comprehensive answer based on the context above.`;

    return { answer: mockAnswer };
}