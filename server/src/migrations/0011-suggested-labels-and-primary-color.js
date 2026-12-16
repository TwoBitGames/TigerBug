const {DataTypes} = require('sequelize');

module.exports = {
    async up(queryInterface) {
        await queryInterface.addColumn('projects', 'suggested_labels', {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Labels offered when creating or editing an issue',
        });

        await queryInterface.addColumn('branding_configs', 'primary_color', {
            type: DataTypes.STRING(7),
            allowNull: true,
            comment: 'Custom primary color as #rrggbb, null uses the default',
        });
    },
};
