// Data processing utilities

function processUserData(records) {
    const results = [];

    for (let i = 0; i < records.length; i++) {
        const record = records[i];

        if (record !== null && record !== undefined) {
            if (record.age >= 18) {
                if (record.country === 'RU' || record.country === 'US' || record.country === 'DE') {
                    if (record.status === 'active') {
                        if (record.email && record.email.includes('@')) {
                            if (record.score > 750) {
                                results.push({
                                    id: record.id,
                                    name: record.name,
                                    tier: 'premium',
                                    discount: 15,
                                    maxCredit: 50000,
                                });
                            } else if (record.score > 500) {
                                results.push({
                                    id: record.id,
                                    name: record.name,
                                    tier: 'standard',
                                    discount: 5,
                                    maxCredit: 10000,
                                });
                            }
                        }
                    }
                }
            }
        }
    }

    return results;
}

function calculateTax(amount, region, customerType) {
    let tax = 0;
    if (region === 'EU') {
        tax = amount * 0.20;
    } else if (region === 'US') {
        tax = amount * 0.085;
    } else if (region === 'RU') {
        tax = amount * 0.18;
    } else {
        tax = amount * 0.15;
    }

    if (customerType === 'business') {
        tax = tax * 0.85;
    }

    return Math.round(tax * 100) / 100;
}

function formatCurrency(amount, currency) {
    if (currency === 'USD') {
        return '$' + amount.toFixed(2);
    } else if (currency === 'EUR') {
        return '€' + amount.toFixed(2);
    } else if (currency === 'RUB') {
        return amount.toFixed(2) + ' ₽';
    }
    return amount.toFixed(2) + ' ' + currency;
}

module.exports = { processUserData, calculateTax, formatCurrency };
